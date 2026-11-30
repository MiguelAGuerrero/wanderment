/**
 * P-118 (the owner, 2026-11-28: "none of the composer buttons work … I actually thought like a step wizard of sorts";
 * "Yes, build the wizard"; "Plain dots"): New is ONE full-screen step wizard — the first screen, then one question per
 * screen, then a review. (Was P-114/P-116: New's bottom sheet with the starts, then the composer in Plan's look.)
 *
 * - **The bar, on every screen:** ✕ (Close: back to where New was opened; nothing is made until a start is chosen),
 *   "New routine", and plain dots — one per screen, this one filled; a screen reader hears "Question 2 of 4" (the dots
 *   carry no visible number).
 * - **The first screen** (`/go/new`): "What do you want to do?", its field (the placeholder an example, clearly one:
 *   "e.g. learn to play piano", dimmer), the five starts as full-width cards (name and line; the one the words point to
 *   filled) and "Start from scratch", link-style. **The cards always respond**: with nothing typed they are
 *   `aria-disabled` — never `disabled`, which would make a tap do nothing at all — and a tap focuses the field from
 *   inside the tap (so a phone raises its keyboard) and says one line, "Say what you want to do first". Return takes the
 *   filled start. A start made: the template copied (`startComposing`), then its first question.
 * - **A question** (`/go/compose/<id>?at=<n>`): its words as the heading, its field (or a follow-up's two answers, as
 *   P-116 has them), then Back · Skip the rest, and Continue (filled) lowest. Each answer goes into the routine's draft
 *   (P-115) as P-114/P-116 write it. **Each screen is a history entry**: the browser's (and the system's) Back step
 *   back through them as Back does. Back keeps what was typed on every screen; an answer changed after Back replaces
 *   the one it wrote (the draft is taken back to where that answer began — `composeAnswer`'s `from` — so nothing is
 *   made twice); unchanged, it and every answer after it stand. Back to the first screen takes the routine its start
 *   made back whole (the start's Undo): there, nothing is made.
 * - **The review** (`?at=review`, "So far" as the last screen): the routine as it stands, in plain words (no braces, no
 *   "gives"), with Back and the filled **Open in Plan** — Plan in Edit with the draft, as the composer always ended,
 *   with "Made “X”" and its one Undo. Skip the rest comes here too.
 * - Never from the runner. Not remembered: opened any other way (a reload, a link), a question's address is the
 *   routine's Plan. Every refusal is said, in one line under the field.
 */
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { addedWords, Ask, Choice, markStart, nextAsk, reviewRows, ReviewRow, STARTS, Start, startOf, StartKey, templateStem, wizardDots } from '@/domain/composer';
import { draftData, draftLength } from '@/domain/draft';
import { readRoutine } from '@/domain/run';
import { RECONNECTING_NOTICE, useStore } from '@/store/useStore';

import { decorative } from '../a11y';
import { Mark } from './marks';
import { goHome } from './Runner';
import { G, SP, TARGET } from './tokens';
import { Btn, Field, focusSoon, GoScreen, GrowField, InputRef, Said, T, TextRef, styles as ui, useKeys, ViewRef } from './ui';

const WEB = Platform.OS === 'web';
const RING = WEB ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: G.focus, outlineOffset: 3 } as object) : null;
const NO_RING = WEB ? ({ outlineStyle: 'none' } as object) : null;

/** The wizard's title, on every screen. */
export const NEW_TITLE = 'New routine';
/** The first screen's question: its heading and its field's name. */
export const NEW_ASK = 'What do you want to do?';
/** P-118: an example, said as one (P-114's "learn to play piano" read like an answer already typed). */
export const NEW_EXAMPLE = 'e.g. learn to play piano';
/** P-118: a start (or Start from scratch, or Return) with nothing typed — the field is focused and this is said. */
export const SAY_FIRST = 'Say what you want to do first';
/** The way to an empty routine (owner, 2026-11-28: "something that expresses you're going to start from zero"). */
export const FROM_SCRATCH = 'Start from scratch';
/** A start refused for a name in use: the app's words for it (Copy…). */
export const NAME_TAKEN = '! A routine already uses that name';
export const CONTINUE = 'Continue';
export const SKIP_REST = 'Skip the rest';
export const BACK = 'Back';
export const OPEN_IN_PLAN = 'Open in Plan';
/** The placeholder's own colour: dimmer than the app's words, so an example never reads as typed. */
const EXAMPLE = '#7E8396';

/** Why something was refused, in one line (P-118: no refusal is silent). */
export function refusalWords(reason: string | undefined, what: 'make' | 'keep' | 'back'): string {
  if (reason === 'same-name') return NAME_TAKEN;
  if (reason === 'empty') return SAY_FIRST;
  if (reason === 'reconnecting') return `! ${RECONNECTING_NOTICE} Try again.`;
  if (reason === 'locked') return '! Saved by a newer version of the app: it can’t be changed here';
  if (reason === 'gone') return '! That routine is no longer here';
  if (what === 'back') return '! It couldn’t be taken back: it is in My routines';
  return what === 'make' ? '! It couldn’t be made. Nothing was changed.' : '! That answer couldn’t be kept. Try again.';
}

/**
 * The wizard going in this page (not data: a reload forgets it, and a question's address then opens the routine's
 * Plan): its start, what was typed on each screen, what each question wrote (and the draft's length where it began).
 */
interface Sitting {
  start: StartKey;
  typed: string;
  /** What is in each question's field (or the follow-up's answer), by its index: Back and Continue keep it. */
  texts: Record<number, string>;
  /** What each question last wrote into the draft (its field's words, or the answer chosen). */
  written: Map<number, string>;
  /** The draft's length when each question first wrote: an answer written again takes the draft back there first. */
  marks: Map<number, number>;
  /** What the last Continue added, said once on the next screen. */
  said: string;
}
const going = new Map<string, Sitting>();

/** What is in a question's field now (Back and Continue keep it). */
function keepText(routineId: string, at: number, text: string) {
  const s = going.get(routineId);
  if (s) s.texts[at] = text;
}
/** What the last Continue added: said once, on the next screen. */
function sayNext(routineId: string, words: string) {
  const s = going.get(routineId);
  if (s) s.said = words;
}

/**
 * A question's answer into the draft — unless it is what that question last wrote (then it, and every answer after it,
 * stand). Written again after Back, the draft goes back to where it began first, so nothing is made twice. `leave` (Skip
 * the rest, ✕): nothing typed never takes a part away (P-116). Refused: nothing changes, and why is returned.
 */
function writeAnswer(routineId: string, start: Start, at: number, value: string, how: 'continue' | 'leave'): { ok: true } | { ok: false; reason?: string } {
  const sitting = going.get(routineId);
  const ask = start.asks[at];
  if (!sitting || !ask) return { ok: true };
  const act = useStore.getState();
  const was = sitting.written.get(at);
  if (was === value) return { ok: true };
  const mark = sitting.marks.get(at) ?? draftLength(act.data, routineId);
  const blank = !ask.choices && !value.trim();
  const quiet = blank && !(how === 'continue' && ask.leavesOut);
  const later = [...sitting.marks.keys()].some((k) => k >= at);
  const did = quiet
    ? later
      ? act.composeBackTo(routineId, mark)
      : { ok: true as const }
    : act.composeAnswer(routineId, start.key, ask.key, ask.lines ? value : value.trim(), sitting.marks.has(at) ? mark : undefined);
  if (!did.ok) return { ok: false, reason: did.reason };
  // (What came after it was written over: those questions write afresh.)
  for (const k of [...sitting.marks.keys()]) if (k > at) sitting.marks.delete(k);
  for (const k of [...sitting.written.keys()]) if (k > at) sitting.written.delete(k);
  sitting.marks.set(at, mark);
  if (quiet && how === 'leave') sitting.written.delete(at);
  else sitting.written.set(at, value);
  return { ok: true };
}

const routinesBase = (fromList: boolean) => (fromList ? '/go/routines' : '/go');
/** Out of the wizard, to where New was opened (home, or My routines), whatever is beneath. */
function leaveTo(fromList: boolean) {
  if (!fromList) return goHome();
  if (router.canGoBack()) router.dismissTo('/go/routines');
  else router.replace('/go/routines');
}

/**
 * Said unavailable, yet still pressable: `aria-disabled` as an attribute and nothing else. (React Native Web turns an
 * `aria-disabled` or `accessibilityState.disabled` prop on a button into the native `disabled` too, and a tap on that
 * does nothing at all — the owner's "none of the composer buttons work".) Native: the screen reader's state only.
 */
function said(unavailable: boolean): object {
  if (!WEB) return { accessibilityState: { disabled: unavailable } };
  return {
    ref: (el: unknown) => {
      const node = el as HTMLElement | null;
      if (node && typeof node.setAttribute === 'function') node.setAttribute('aria-disabled', unavailable ? 'true' : 'false');
    },
  };
}

/** The bar on every screen: ✕ (its way out), the title, the plain dots. */
/** `stepId`: its spoken step's id — one per screen (the screens beneath stay in the page: an id is never shared). */
function WizardBar({ onClose, dots, closeTestID, stepId }: { onClose: () => void; dots: { total: number; current: number; spoken: string }; closeTestID: string; stepId: string }) {
  return (
    <View style={styles.bar} testID="go-wizard-bar">
      <Btn kind="plain" mark="close" spoken="Close" onPress={onClose} style={ui.square} testID={closeTestID} />
      <T role="heading" aria-level={1} accessibilityRole="header" title size={20} style={styles.title} testID="go-wizard-title">
        {NEW_TITLE}
      </T>
      <View style={styles.dots} testID="go-wizard-dots">
        {/* (For a screen reader only — the dots show no number; the field and the heading point to it.) */}
        <Text style={ui.hidden} nativeID={stepId} testID="go-wizard-step">
          {dots.spoken}
        </Text>
        <View style={styles.dotRow} testID="go-wizard-dot-row" {...decorative}>
          {Array.from({ length: dots.total }, (_, i) => (
            <View key={i} testID="go-wizard-dot" {...{ dataSet: { on: i === dots.current ? 'true' : 'false' } }} style={[styles.dot, i === dots.current && styles.dotOn]} />
          ))}
        </View>
      </View>
    </View>
  );
}

/**
 * The first screen (`/go/new`; `?from=routines`: opened from My routines; `?start=<key>`: a library template's Copy… —
 * that start is the filled one, and the field starts with the template's own words, "Learn ").
 */
export function NewWizard() {
  const params = useLocalSearchParams<{ from?: string; start?: string }>();
  const fromList = params.from === 'routines';
  const given = STARTS.find((s) => s.key === params.start);
  const stem = given ? templateStem(given) : '';
  const focused = useIsFocused();
  const act = useStore.getState;
  const [name, setName] = useState(stem);
  /** The one line under the field: "Say what you want to do first", or why a start was refused. */
  const [why, setWhy] = useState('');
  const field = useRef<InputRef>(null);
  /** The routine a start made from here (gone again when Back comes back here). */
  const made = useRef<{ id: string; name: string } | null>(null);
  const typed = name.trim();
  // (A template's own words alone — "Learn" — are not yet something to do.)
  const ready = !!typed && typed !== stem.trim();
  const marked: StartKey = given?.key ?? markStart(name) ?? 'work';
  const q = fromList ? '&from=routines' : '';

  // Arriving — and coming back here by Back from the first question, where the routine its start made is taken back.
  useEffect(() => {
    if (!focused) return;
    const had = made.current;
    if (had) {
      made.current = null;
      going.delete(had.id);
      const did = act().uncompose(had.id);
      if (!did.ok) setWhy(refusalWords(did.reason, 'back'));
    }
    focusSoon(field);
  }, [focused, act]);

  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.replace(routinesBase(fromList));
  };
  useKeys(focused, { Escape: leave }, true);

  /** Nothing typed: the field takes the focus now — inside the tap, so a phone raises its keyboard — and says so. */
  const sayFirst = () => {
    setWhy(SAY_FIRST);
    field.current?.focus();
  };
  const start = (s: Start) => {
    if (!ready) return sayFirst();
    const did = act().startComposing(s.key, name);
    if (!did.ok || !did.routineId) return setWhy(refusalWords(did.ok ? undefined : did.reason, 'make'));
    setWhy('');
    const id = did.routineId;
    // A start with nothing to ask (none since P-116; kept for one added without questions): straight to its Plan, in Edit.
    if (!s.asks.length) {
      act().composed(id);
      router.replace(`/go/routine/${id}${fromList ? '?from=routines' : ''}`);
      return;
    }
    made.current = { id, name: readRoutine(act().data, id)?.words ?? '' };
    going.set(id, { start: s.key, typed: name, texts: {}, written: new Map(), marks: new Map(), said: '' });
    router.push(`/go/compose/${id}?at=0${q}`);
  };
  /** New as it was: the empty routine, and its Plan in this screen's place. */
  const scratch = () => {
    if (!ready) return sayFirst();
    const did = act().createRoutine(name);
    if (!did.ok || !did.routineId) return setWhy(refusalWords(did.ok ? undefined : did.reason, 'make'));
    router.replace(`/go/routine/${did.routineId}${fromList ? '?from=routines' : ''}`);
  };

  return (
    <GoScreen testID="go-new-page">
      {/* (Its test id is the sheet's that New was: specs open New and find its field, starts and Start from scratch in it.) */}
      <View style={ui.flex} testID="go-new-sheet" {...{ dataSet: { moving: 'false' } }}>
        <WizardBar onClose={leave} dots={wizardDots(startOf(marked), {}, 'new')} closeTestID="go-new-close" stepId="go-new-step" />
        <ScrollView style={ui.flex} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" testID="go-new-body">
          <T role="heading" aria-level={2} accessibilityRole="header" bold size={22} nativeID="go-new-ask" testID="go-new-ask">
            {NEW_ASK}
          </T>
          {/* (It wraps: what was typed is never cut off, at 200 % text too.) */}
          <GrowField
            ref={field}
            value={name}
            onChangeText={(t) => {
              setName(t.replace(/\n/g, ' '));
              setWhy('');
            }}
            accessibilityLabel={NEW_ASK}
            aria-describedby={why ? 'go-new-why go-new-step' : 'go-new-step'}
            placeholder={NEW_EXAMPLE}
            placeholderTextColor={EXAMPLE}
            maxLength={200}
            returnKeyType="go"
            onSubmit={() => start(startOf(marked))}
            testID="go-new-name"
          />
          {!!why && (
            <T color={why === SAY_FIRST ? G.text : G.err} role="alert" nativeID="go-new-why" testID={why === SAY_FIRST ? 'go-new-hint' : 'go-new-taken'}>
              {why}
            </T>
          )}
          <View style={styles.starts} testID="go-new-starts">
            {STARTS.map((s) => (
              <StartCard key={s.key} start={s} filled={ready && s.key === marked} unready={!ready} onPress={() => start(s)} />
            ))}
          </View>
          {/* (Its test id is New's old Plan: it does exactly what that did.) Link-style: the quiet way, under the starts. */}
          <Pressable
            onPress={scratch}
            accessibilityRole="button"
            accessibilityLabel={ready ? `${FROM_SCRATCH}: ${typed}` : FROM_SCRATCH}
            {...said(!ready)}
            testID="go-new-plan"
            style={(state) => [styles.link, state.pressed && { opacity: 0.75 }, (state as { focused?: boolean }).focused ? RING : NO_RING]}>
            <T style={styles.linkWords}>{FROM_SCRATCH}</T>
          </Pressable>
        </ScrollView>
      </View>
    </GoScreen>
  );
}

/**
 * One start: a full-width card — its name, and its line under it (≥ 48 px). The marked one is the screen's filled
 * button. With nothing typed it is `aria-disabled` (said so) but still answers a tap.
 */
function StartCard({ start, filled, unready, onPress }: { start: Start; filled: boolean; unready: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      // (Its words, as shown, then — the mark not colour alone — "suggested".)
      accessibilityLabel={`${start.label}, ${start.line}${filled ? ', suggested' : ''}`}
      {...said(unready)}
      testID="go-new-start"
      {...{ dataSet: { start: start.key, marked: filled ? 'true' : 'false' } }}
      style={(state) => [ui.btn, styles.card, ui.filledRoom, filled && ui.filled, state.pressed && { opacity: 0.75 }, (state as { focused?: boolean }).focused ? RING : NO_RING]}>
      {/* One run of words — its name, then its line under it — as New's rows were (its spoken name holds them in order). */}
      <T color={filled ? G.ink : G.dim}>
        <Text style={[styles.cardName, { color: filled ? G.ink : G.text }]}>{start.label}</Text>
        {'\n'}
        {start.line}
      </T>
    </Pressable>
  );
}

/** The review's rows: the routine as it stands, in plain words, read-only. */
function Review({ rows }: { rows: ReviewRow[] }) {
  return (
    <View style={styles.rows} testID="go-compose-rows" role="list">
      {rows.map((r, i) => (
        <View key={i} role="listitem" style={[styles.row, { paddingLeft: r.depth * SP.s3 }]} testID="go-compose-row" {...{ dataSet: { kind: r.kind, depth: String(r.depth) } }}>
          <View style={[styles.rowWords, r.kind === 'item' && styles.item]}>
            {(r.kind === 'call' || r.kind === 'slot') && <Mark name="routine" size={18} color={G.dim} />}
            <T bold={r.kind === 'call' || r.kind === 'part'} style={styles.flexText} testID="go-compose-words">
              {r.words}
            </T>
          </View>
          {r.with?.map((w) => (
            <T key={w} dim>
              {w}
            </T>
          ))}
        </View>
      ))}
    </View>
  );
}

/** A question (`?at=<n>`) or the review (`?at=review`) of the wizard going for this routine. */
export function Composer({ routineId }: { routineId: string }) {
  const params = useLocalSearchParams<{ from?: string; at?: string }>();
  const fromList = params.from === 'routines';
  const review = params.at === 'review';
  const at = review ? -1 : Math.max(0, Number(params.at ?? 0) || 0);
  const focused = useIsFocused();
  const data = useStore((s) => s.data);
  const act = useStore.getState;
  /** Whether this wizard is going in this page (not after a reload or a link): read once, as it arrives. */
  const [live] = useState(() => going.has(routineId));
  const sitting = live ? going.get(routineId) : undefined;
  const [text, setText] = useState(() => sitting?.texts[at] ?? '');
  const [why, setWhy] = useState('');
  /** What the last Continue added (said once, here). */
  const [said] = useState(() => sitting?.said ?? '');
  /** A list's field grows with what is typed (one item per line), never cutting it off. */
  const [tall, setTall] = useState(0);
  const field = useRef<InputRef>(null);
  const firstChoice = useRef<ViewRef>(null);
  const heading = useRef<TextRef>(null);
  /** Moving on (or back) was pressed: a second press does nothing — one screen per press — and specs wait for the next. */
  const [leaving, setLeaving] = useState(false);
  /** The same, at once (a second press in the same moment, before the screen draws again). */
  const left = useRef(false);
  const routine = readRoutine(data, routineId);
  const gone = !routine || !!routine.removedAt;
  const start = sitting ? startOf(sitting.start) : undefined;
  const ask: Ask | undefined = start && !review ? start.asks[at] : undefined;
  const plan = `/go/routine/${routineId}${fromList ? '?from=routines' : ''}`;
  const q = fromList ? '&from=routines' : '';

  // Not going in this page (a reload, a link) or no such question: its Plan (in Edit, the draft kept). Taken back (its
  // Undo) while here: out.
  useEffect(() => {
    if (!focused) return;
    if (gone) leaveTo(fromList);
    else if (!sitting || !start || (!review && !ask)) router.replace(plan);
  }, [focused, gone, sitting, start, review, ask, plan, fromList]);
  // Arriving (or back here by Back): the focus to its field, its first answer, or — the review — its heading.
  // (Back here again: it can be left again.)
  const [seen, setSeen] = useState(focused);
  if (seen !== focused) {
    setSeen(focused);
    if (focused) setLeaving(false);
  }
  useEffect(() => {
    if (!focused) return;
    left.current = false;
    focusSoon(review ? heading : ask?.choices ? firstChoice : field);
  }, [focused, review, ask]);
  const out = () => keep() && end('out');
  useKeys(focused, { Escape: () => void out() }, true);
  if (gone || !sitting || !start || (!review && !ask)) return <GoScreen testID="go-compose" settled={false}>{null}</GoScreen>;

  const answers: Record<number, string> = { ...sitting.texts, ...(ask && { [at]: text }) };
  const dots = wizardDots(start, answers, review ? 'review' : at);

  function write(value: string, how: 'continue' | 'leave'): boolean {
    const did = writeAnswer(routineId, start!, at, value, how);
    setWhy(did.ok ? '' : refusalWords(did.reason, 'keep'));
    return did.ok;
  }
  function keep(): boolean {
    return review || !ask ? true : write(ask.choices ? (sitting!.written.get(at) ?? '') : text, 'leave');
  }
  function end(to: 'plan' | 'out') {
    // (Its entry stays for the screens still standing until they go; the next New starts a sitting of its own.)
    act().composed(routineId);
    if (to === 'out') return leaveTo(fromList);
    // Plan in this wizard's place: the screens beneath go, so Back from Plan is where New was opened.
    if (router.canGoBack()) router.dismissTo(routinesBase(fromList));
    else router.replace(routinesBase(fromList));
    router.push(plan);
  }
  const to = (next: number | 'review') => {
    if (left.current) return;
    left.current = true;
    setLeaving(true);
    router.push(`/go/compose/${routineId}?at=${next}${q}`);
  };
  const back = () => {
    if (left.current) return;
    left.current = true;
    setLeaving(true);
    if (router.canGoBack()) router.back();
    else router.replace(plan);
  };
  const next = () => {
    if (leaving || left.current || !ask || !write(text, 'continue')) return;
    sayNext(routineId, addedWords(ask, text));
    const k = nextAsk(start, at, text);
    to(k < start.asks.length ? k : 'review');
  };
  /** A follow-up answered (P-116): into the routine at once, then on. */
  const choose = (c: Choice) => {
    if (leaving || left.current || !write(c.key, 'continue')) return;
    sayNext(routineId, '');
    const k = nextAsk(start, at, '');
    to(k < start.asks.length ? k : 'review');
  };
  const skip = () => !leaving && !left.current && keep() && to('review');
  const question = ask?.question(sitting.typed) ?? '';
  // (Ids of this screen's own: the screens before it stay in the page, hidden.)
  const stepId = `go-wizard-step-${review ? 'review' : at}`;
  const questionId = `go-compose-question-${at}`;
  const rows = review ? reviewRows(draftData(data, routineId), routineId) : [];

  return (
    <GoScreen testID="go-compose" settled={focused && !leaving}>
      <WizardBar onClose={out} dots={dots} closeTestID="go-compose-out" stepId={stepId} />
      {!!said && <Said text={said} testID="go-compose-said" />}
      <ScrollView style={ui.flex} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" testID="go-compose-list">
        {review ? (
          <>
            <T ref={heading} role="heading" aria-level={2} accessibilityRole="header" aria-describedby={stepId} bold size={22} style={NO_RING} testID="go-compose-name" {...(WEB && ({ tabIndex: -1 } as object))}>
              {routine.words}
            </T>
            <T dim testID="go-compose-review-line">
              Look it over in Plan, then Save it.
            </T>
            <Review rows={rows} />
          </>
        ) : (
          <View style={styles.ask}>
            {/* (The routine being made, named from what was typed: the question is about it.) */}
            <T dim testID="go-compose-name">
              {routine.words}
            </T>
            <T role="heading" aria-level={2} accessibilityRole="header" bold size={22} testID="go-compose-question" nativeID={questionId}>
              {question}
            </T>
            {ask!.choices ? (
              <View role="group" aria-labelledby={questionId} style={styles.choices} testID="go-compose-choices">
                {ask!.choices.map((c, i) => (
                  <Btn key={c.key} ref={i === 0 ? firstChoice : undefined} label={c.label} onPress={() => choose(c)} testID="go-compose-choice" dataSet={{ choice: c.key }} pressed={sitting.written.get(at) === c.key} />
                ))}
              </View>
            ) : ask!.lines ? (
              <Field
                key={ask!.key}
                ref={field}
                value={text}
                onChangeText={(t) => {
                  setText(t);
                  keepText(routineId, at, t);
                  setWhy('');
                }}
                accessibilityLabel={question}
                aria-describedby={stepId}
                placeholder={ask!.placeholder}
                placeholderTextColor={EXAMPLE}
                multiline
                maxLength={4000}
                onContentSizeChange={(e) => setTall(Math.ceil(e.nativeEvent.contentSize.height))}
                style={[styles.lines, { height: Math.max(TARGET * 2, tall + 4) }]}
                testID="go-compose-field"
              />
            ) : (
              <GrowField
                key={ask!.key}
                ref={field}
                value={text}
                onChangeText={(t) => {
                  const one = t.replace(/\n/g, ' ');
                  setText(one);
                  keepText(routineId, at, one);
                  setWhy('');
                }}
                accessibilityLabel={question}
                aria-describedby={stepId}
                placeholder={ask!.placeholder}
                placeholderTextColor={EXAMPLE}
                maxLength={2000}
                onSubmit={next}
                style={styles.one}
                testID="go-compose-field"
              />
            )}
            {!!why && (
              <T color={G.err} role="alert" testID="go-compose-why">
                {why}
              </T>
            )}
          </View>
        )}
      </ScrollView>
      {/* Back at the left, Skip the rest the right side door; the filled button lowest. */}
      <View style={styles.doors}>
        <Btn mark="back" label={BACK} onPress={back} testID="go-compose-back" />
        {!review && <Btn label={SKIP_REST} onPress={skip} testID="go-compose-skip" />}
      </View>
      <View style={styles.foot}>
        {review ? (
          <Btn kind="filled" label={OPEN_IN_PLAN} size={18} style={styles.forward} onPress={() => end('plan')} testID="go-compose-open" />
        ) : (
          !ask!.choices && <Btn kind="filled" label={CONTINUE} size={18} style={styles.forward} onPress={next} testID="go-compose-continue" />
        )}
      </View>
    </GoScreen>
  );
}

const styles = StyleSheet.create({
  bar: { minHeight: 56, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: SP.s2, paddingHorizontal: SP.s2, paddingTop: SP.s1, borderBottomWidth: 1, borderBottomColor: G.line },
  title: { flexGrow: 1, flexShrink: 1, letterSpacing: 1 },
  dots: { minHeight: TARGET, justifyContent: 'center', paddingHorizontal: SP.s2 },
  dotRow: { flexDirection: 'row', gap: SP.s2 },
  dot: { width: 10, height: 10, borderWidth: 2, borderColor: G.dim },
  dotOn: { backgroundColor: G.text, borderColor: G.text },
  body: { flexGrow: 1, padding: SP.s3, paddingBottom: SP.s2, gap: SP.s3 },
  starts: { gap: SP.s2 },
  card: { flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'center', gap: 0, paddingVertical: SP.s2 },
  cardName: { fontWeight: '600', fontSize: 18 },
  link: { minHeight: TARGET, minWidth: TARGET, justifyContent: 'center', alignSelf: 'flex-start', paddingHorizontal: SP.s1 },
  linkWords: { textDecorationLine: 'underline' },
  ask: { gap: SP.s2 },
  choices: { gap: SP.s2 },
  // (Room for a placeholder that wraps, at 200 % text: never cut.)
  one: { minHeight: TARGET * 2 },
  lines: { textAlignVertical: 'top' },
  rows: { gap: SP.s2 },
  row: { gap: 0 },
  rowWords: { flexDirection: 'row', alignItems: 'center', gap: SP.s1 },
  item: { borderLeftWidth: 2, borderColor: G.line, paddingLeft: SP.s2 },
  flexText: { flexShrink: 1 },
  doors: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: SP.s2, paddingHorizontal: SP.s3, paddingTop: SP.s1, paddingBottom: SP.s2 },
  foot: { paddingHorizontal: SP.s3, paddingBottom: SP.s3, paddingTop: SP.s1 },
  forward: { minHeight: 56 },
});
