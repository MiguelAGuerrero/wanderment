/**
 * P-114 (B-19 slice 1, the owner: "a composer of sorts guide you through a set up of a routine … leverage the library
 * functions as a scaffold"): starting something new through a composer. Pure: the five starts on New's sheet, the mark
 * from the first words typed, the questions, and what each answer does to the routine.
 *
 * - **A start is a library template** (`libraryContent.ts`), copied by the existing Copy path (`copyFromLibrary`) under
 *   a name made from what was typed (`composedName`, values.ts). The copy is saved at once, as + New saves its empty
 *   routine; its draft is begun in the same write (P-115), and **every answer goes into that draft** (`draftEdit`), so
 *   the composer ends in Plan in Edit with its result unsaved: Save keeps it, Cancel discards the answers.
 * - **An answer replaces the template step that would have asked for it when run** (B-19 journey 4), in the person's
 *   own words; template steps not asked about stay in the library's words, and say "it" for what is fixed for this
 *   routine (its aim). An answer of several lines is a list kept in the routine (a for each's kept list: P-108).
 * - **Nothing typed leaves that part as the template has it.** Every answer on its own leaves a valid routine.
 *
 * Slice 1 composed Make it and Work it out. P-116 (slice 2) adds Learn it, Find out and Decide, and Journey 3's plain
 * follow-ups — a question with two answers, asked only when the answer before it held a list. Find out's {question} and
 * Decide's {decision} are what was typed (the name says it; the steps say "it"): never asked again when run. Under Learn
 * it, an empty answer about parts or topics leaves that part (Practise, Study) out of the routine.
 */
import { beginDraft, draftBackTo, DraftResult, draftData, draftEdit } from './draft';
import { copyFromLibrary, library, libraryPreview, PreviewRow } from './library';
import { bindingsOf, callIO, editRoutine, Env, isRef, isStep, Item, outOf, readRoutine, RoutineEdit, routineNamed, slotOf } from './run';
import { Data, Id } from './types';
import { composedName, joinItems, madeThing, nameKey, parseWords, partsOf, renameIn, startObject, StartKey, typedLine, whatFor } from './values';

export type { StartKey } from './values';

/** One of a follow-up's two answers: its button's words. */
export interface Choice {
  key: string;
  label: string;
}

/** One question: its words (woven from what was typed, or plain), its field's hint, and whether its answer is several lines. */
export interface Ask {
  key: 'for' | 'done' | 'ways' | 'try' | 'first' | 'after' | 'aim' | 'parts' | 'more' | 'topics' | 'guess' | 'sources' | 'options' | 'tests';
  question: (typed: string) => string;
  placeholder: string;
  /** Several things, one per line (a multi-line field; Return is a new line). */
  lines: boolean;
  /** P-116, a plain follow-up (B-19 journey 3): no field, two answers — asked only when the answer before held a list. */
  choices?: readonly [Choice, Choice];
  /** P-116: Continue with nothing typed leaves this part out of the routine (Learn it's Practise, Study). */
  leavesOut?: true;
}

export interface Start {
  key: StartKey;
  /** As the sheet shows it ("Make it"). */
  label: string;
  /** Its one short line (the owner's words, B-19 "Answered by the owner"). */
  line: string;
  /** The library template it copies. */
  lib: Id;
  /** A name the template's steps read that this routine fixes (its aim): they say "it" instead. */
  aim?: string;
  /** Its questions, in order; at most four (B-19). */
  asks: Ask[];
}

const plain = (q: string) => () => q;
const ONE_PER_LINE = 'One per line';
/** B-19 journey 3, after a list of parts or sources. */
export const MORE_ASK = 'Is that all of them, or will you find more as you go?';
const MORE: Ask = {
  key: 'more',
  question: plain(MORE_ASK),
  placeholder: '',
  lines: false,
  choices: [
    { key: 'all', label: 'That’s all' },
    { key: 'more', label: 'I’ll find more' },
  ],
};
/** B-19 journey 3, after the ways in Make it. */
export const TRY_ASK = 'Try each of these, or pick one now?';

/** The five starts, in the sheet's fixed order (B-19 journey 1; the default first). */
export const STARTS: readonly Start[] = [
  {
    key: 'work',
    label: 'Work it out',
    line: 'figure it out as you go',
    lib: 'lib-work-out',
    aim: 'aim',
    asks: [
      { key: 'first', question: plain('What’s the first small step?'), placeholder: 'Something you could do now', lines: false },
      { key: 'after', question: plain('What comes after that, if you know?'), placeholder: ONE_PER_LINE, lines: true },
    ],
  },
  {
    key: 'make',
    label: 'Make it',
    line: 'something to build or finish',
    lib: 'lib-make',
    asks: [
      { key: 'for', question: whatFor, placeholder: 'Who it’s for, and what it should do', lines: false },
      { key: 'done', question: plain('How will you know it’s done?'), placeholder: ONE_PER_LINE, lines: true },
      { key: 'ways', question: plain('What are a few ways you could make it?'), placeholder: ONE_PER_LINE, lines: true },
      {
        key: 'try',
        question: plain(TRY_ASK),
        placeholder: '',
        lines: false,
        choices: [
          { key: 'each', label: 'Try each' },
          { key: 'one', label: 'Pick one now' },
        ],
      },
    ],
  },
  {
    key: 'learn',
    label: 'Learn it',
    line: 'something to get better at',
    lib: 'lib-learn',
    asks: [
      { key: 'aim', question: plain('What do you want to be able to do?'), placeholder: 'Something you could do by the end', lines: false },
      { key: 'parts', question: partsOf, placeholder: ONE_PER_LINE, lines: true, leavesOut: true },
      MORE,
      { key: 'topics', question: plain('Is there anything to study as well?'), placeholder: ONE_PER_LINE, lines: true, leavesOut: true },
    ],
  },
  {
    key: 'find',
    label: 'Find out',
    line: 'a question to answer',
    lib: 'lib-find-out',
    aim: 'question',
    asks: [
      { key: 'guess', question: plain('What do you think the answer is?'), placeholder: 'Your best guess', lines: false },
      { key: 'sources', question: plain('Where would you look first?'), placeholder: ONE_PER_LINE, lines: true },
      MORE,
    ],
  },
  {
    key: 'decide',
    label: 'Decide',
    line: 'a choice to make',
    lib: 'lib-decide',
    aim: 'decision',
    asks: [
      { key: 'options', question: plain('What are you choosing between?'), placeholder: ONE_PER_LINE, lines: true },
      { key: 'tests', question: plain('What matters to you in this choice?'), placeholder: ONE_PER_LINE, lines: true },
    ],
  },
];

/** The ask after `at`, given the answer just written there: a follow-up is skipped unless that answer held a list. */
export function nextAsk(start: Start, at: number, answer: string): number {
  let k = at + 1;
  while (k < start.asks.length && start.asks[k].choices && !linesOf(answer).length) k++;
  return k;
}

/** P-116: Find out's leads are found out by this routine (a copy of the template), so the routine's own question stays its own. */
export const FIND_MORE = 'Find out more';
/** Find out's first sources, kept in the routine: the places to look the person named. */
const PLACES = { list: 'places', item: 'place' };

export const startOf = (key: StartKey): Start => STARTS.find((s) => s.key === key)!;

/**
 * B-19 journey 1, "a little inference": the start the first words typed point to — or undefined when nothing is
 * recognised (then the sheet fills Work it out, the default: the owner's ruling). It never chooses: it only marks.
 */
export function markStart(typed: string): StartKey | undefined {
  const t = typedLine(typed).toLowerCase().replace(/^to\s+/, '');
  if (!t) return undefined;
  if (/^(learn|learning)\b/.test(t) || /^(get|getting) better at\b/.test(t)) return 'learn';
  if (/^(find|finding) out\b/.test(t) || /^(why|how)\b/.test(t)) return 'find';
  if (/^(decide|deciding|whether)\b/.test(t)) return 'decide';
  if (/^(make|making|build|building|write|writing|finish|finishing)\b/.test(t)) return 'make';
  if (/\?$/.test(t)) return 'find';
  if (/\sor\s/.test(t)) return 'decide';
  return undefined;
}

/** What a list answer holds: one item per line, each as typed (trimmed), blank lines dropped. Never split at commas. */
export const linesOf = (text: string): string[] =>
  (typeof text === 'string' ? text.split(/\r?\n/) : [])
    .map((l) => l.trim())
    .filter(Boolean);

/** Words that go into a step as they are: a brace is literal ("{{"), never a value's name. */
const literal = (s: string) => s.replace(/\{/g, '{{').replace(/\}/g, '}}');

// ───────── reading the routine as it stands (the draft) ─────────

const itemsOf = (view: Data, seq: Id): Item[] => readRoutine(view, seq)?.items ?? [];
/** The call's routine, if the row is a call (a named routine used as a step). */
const calleeOf = (view: Data, i: Item): Id | undefined => (isRef(i) && readRoutine(view, i.ref)?.named ? i.ref : undefined);
/** The row gives `name` (a step that gives it, or a call whose routine does). */
const gives = (view: Data, i: Item, name: string): boolean => {
  if (outOf(i) !== undefined) return nameKey(outOf(i)!) === nameKey(name);
  const c = calleeOf(view, i);
  return !!c && callIO(view, c).gives.some((g) => nameKey(g) === nameKey(name));
};
/** The inputs of a call that read `name` where it runs: bound to it by name, or not bound and called so. */
const inputsReading = (view: Data, i: Item, name: string): string[] => {
  const c = calleeOf(view, i);
  if (!c) return [];
  const binds = bindingsOf(i);
  return callIO(view, c).asks.filter((input) => {
    const b = binds.find((x) => nameKey(x.input) === nameKey(input));
    return b ? 'name' in b && nameKey(b.name) === nameKey(name) : nameKey(input) === nameKey(name);
  });
};
/** The for each row over `list` (given above, not kept yet), and the sequence it opens. */
const eachOver = (view: Data, seq: Id, list: string): { row: Item; block: Id } | undefined => {
  for (const i of itemsOf(view, seq)) {
    const s = isRef(i) ? readRoutine(view, i.ref) : undefined;
    if (s?.each && nameKey(s.each.list) === nameKey(list)) return { row: i, block: s.id };
  }
  return undefined;
};

/** Applies edits one after another into the draft, each reading the draft as the last left it. Refused whole if one is. */
class Into {
  constructor(
    public data: Data,
    private root: Id,
    private env: Env,
  ) {}
  failed: DraftResult | undefined;
  get view(): Data {
    return draftData(this.data, this.root);
  }
  edit(seq: Id, edit: RoutineEdit): boolean {
    if (this.failed) return false;
    const r = draftEdit(this.data, this.root, { seq, edit }, this.env);
    if (!r.ok) {
      this.failed = r;
      return false;
    }
    this.data = r.data;
    return true;
  }
}

/**
 * The step that would have given `name` is the answer instead: its words, giving nothing; what read it is given `words`.
 * (P-116, slice 1's decision 3: Make it's {brief} readers are given the thing being made, not the purpose typed — "List
 * what must be true for a zine about my street to be done", never "… for so neighbours notice the street …".)
 */
function answerStep(w: Into, root: Id, name: string, answer: string, words: string) {
  const step = itemsOf(w.view, root).find((i) => isStep(i) && outOf(i) !== undefined && nameKey(outOf(i)!) === nameKey(name));
  if (!step) return;
  w.edit(root, { kind: 'reword', item: step.id, text: literal(answer) });
  w.edit(root, { kind: 'gives', item: step.id });
  fixValue(w, root, name, words, false);
}

/** P-116: the routine's first plain step (one that gives nothing) is the answer, in the person's words. */
function answerFirst(w: Into, root: Id, answer: string) {
  const step = itemsOf(w.view, root).find((i) => isStep(i) && !slotOf(i) && outOf(i) === undefined);
  if (step) w.edit(root, { kind: 'reword', item: step.id, text: literal(answer) });
}

/** The sequence (the routine, or a block or part inside it, never another routine) whose own rows hold the for each over `list`. */
function seqOfEach(view: Data, seq: Id, list: string): Id | undefined {
  if (eachOver(view, seq, list)) return seq;
  for (const i of itemsOf(view, seq)) {
    const sub = isRef(i) ? readRoutine(view, i.ref) : undefined;
    if (sub && !sub.named) {
      const found = seqOfEach(view, sub.id, list);
      if (found) return found;
    }
  }
  return undefined;
}

/** P-116: the In any order part that holds the for each over `list` is left out (B-19: "Nothing typed — that part is left out"). */
function dropPart(w: Into, root: Id, list: string) {
  const at = seqOfEach(w.view, root, list);
  if (!at) return;
  for (const s of Object.keys(w.view.routines)) {
    const block = readRoutine(w.view, s);
    if (!block?.any) continue;
    const row = block.items.find((p) => isRef(p) && p.ref === at);
    if (row) w.edit(block.id, { kind: 'remove', item: row.id });
  }
}

/** P-116, "That's all" (B-19 journey 3): the steps inside the for each over `list` that change the list go — it stays as typed. */
function dropAdjust(w: Into, root: Id, list: string) {
  const seq = seqOfEach(w.view, root, list);
  const block = seq && eachOver(w.view, seq, list)?.block;
  if (!block) return;
  for (const i of itemsOf(w.view, block)) if (gives(w.view, i, list)) w.edit(block, { kind: 'remove', item: i.id });
}

/**
 * P-116 (Decide): the call to Weigh the options — the call that gives {tests} and {choice} — made into its own rows here,
 * so the person's options and what matters can be given to what it calls. A name the call was given as words is "it" in
 * a step, and those words in a call. Anything but plain steps and calls inside: left as it is.
 */
function inlineWeigh(w: Into, root: Id) {
  const rows = itemsOf(w.view, root);
  const row = rows.find((i) => {
    const c = calleeOf(w.view, i);
    const io = c ? callIO(w.view, c).gives.map(nameKey) : [];
    return io.includes('tests') && io.includes('choice');
  });
  if (!row) return;
  const inner = itemsOf(w.view, calleeOf(w.view, row)!);
  if (inner.some((i) => !(isStep(i) && !slotOf(i)) && !calleeOf(w.view, i))) return;
  const outer = bindingsOf(row);
  const bound = (name: string) => outer.find((b) => nameKey(b.input) === nameKey(name));
  let prev: Id | null = rows[rows.indexOf(row) - 1]?.id ?? null;
  const added = () => {
    const now = itemsOf(w.view, root);
    return now[prev === null ? 0 : now.findIndex((i) => i.id === prev) + 1];
  };
  for (const i of inner) {
    const callee = calleeOf(w.view, i);
    if (callee) {
      if (!w.edit(root, { kind: 'addCall', routine: callee, after: prev })) return;
      const made = added();
      for (const b of bindingsOf(i)) {
        const o = 'name' in b ? bound(b.name) : undefined;
        const from = o ?? b;
        const to = 'typed' in from ? { typed: from.typed } : 'name' in from ? { name: from.name } : { ask: true as const };
        w.edit(root, { kind: 'bind', item: made.id, input: b.input, to });
      }
      prev = made.id;
    } else if (isStep(i)) {
      const text = parseWords(i.text)
        .map((p) => (p.kind === 'text' ? literal(p.text) : (() => {
          const o = bound(p.name);
          return o && 'typed' in o ? 'it' : o && 'name' in o ? `{${o.name}}` : p.raw;
        })()))
        .join('');
      if (!w.edit(root, { kind: 'addStep', text, after: prev })) return;
      const made = added();
      const out = outOf(i);
      if (out) w.edit(root, { kind: 'gives', item: made.id, name: out });
      prev = made.id;
    }
  }
  w.edit(root, { kind: 'remove', item: row.id });
}

/**
 * P-116 (Find out): the routine's leads are found out by "Find out more" — a copy of the template that calls itself, as the
 * library's does — so this routine's own question can be what was typed. The person's own "Find out more" is used if it
 * asks for a {question}; otherwise (or if this routine is the one so named) each lead is a plain step. On the copy as
 * saved (before its draft): Cancel keeps it, and the routine still runs.
 */
function leadsElsewhere(data: Data, root: Id, env: Env): Data | undefined {
  const leads = eachOver(data, root, 'leads');
  const self = leads && itemsOf(data, leads.block).find((i) => isRef(i) && i.ref === root);
  if (!leads || !self) return data;
  let d = data;
  let to: Id | undefined;
  const theirs = routineNamed(d, FIND_MORE);
  if (theirs && theirs.id !== root && callIO(d, theirs.id).asks.some((a) => nameKey(a) === 'question')) to = theirs.id;
  else if (!theirs) {
    const c = copyFromLibrary(d, 'lib-find-out', env, { words: FIND_MORE });
    if (c.ok && c.routineId) [d, to] = [c.data, c.routineId];
  }
  const ok = (r: { ok: boolean; data: Data }) => (r.ok ? ((d = r.data), true) : false);
  if (to) {
    if (!ok(editRoutine(d, leads.block, { kind: 'addCall', routine: to, after: self.id }, env))) return undefined;
    const row = itemsOf(d, leads.block)[itemsOf(d, leads.block).findIndex((i) => i.id === self.id) + 1];
    if (!ok(editRoutine(d, leads.block, { kind: 'bind', item: row.id, input: 'question', to: { name: 'lead' } }, env))) return undefined;
  } else if (!ok(editRoutine(d, leads.block, { kind: 'addStep', text: 'Find out: {lead}', after: self.id }, env))) return undefined;
  return ok(editRoutine(d, leads.block, { kind: 'remove', item: self.id }, env)) ? d : undefined;
}

/** `name` is fixed for this routine: what gave it (a step that would have asked, a call) goes, and each call reading it is given `words`. */
function fixValue(w: Into, root: Id, name: string, words: string, dropGivers = true) {
  for (const i of itemsOf(w.view, root)) for (const input of inputsReading(w.view, i, name)) w.edit(root, { kind: 'bind', item: i.id, input, to: { typed: words } });
  if (!dropGivers) return;
  for (const i of itemsOf(w.view, root)) if (gives(w.view, i, name)) w.edit(root, { kind: 'remove', item: i.id });
}

/**
 * The for each over `list` holds these items, kept in the routine (P-108): the list's makers (the step or call that
 * would have given it when run) go, a call that read it is given the items in words, and the block is made again as a
 * kept list with the same steps inside. Already kept: the items are added to it.
 */
function keepList(w: Into, root: Id, list: string, items: string[], as?: { list: string; item: string }) {
  if (!items.length) return;
  const had = eachOver(w.view, root, list);
  if (!had) return;
  const block = readRoutine(w.view, had.block)!;
  if (block.each?.kept) {
    w.edit(had.block, { kind: 'keptList', items: [...block.each.kept, ...items] });
    return;
  }
  const inside = itemsOf(w.view, had.block);
  // (Only plain steps, routine rows and calls are made again; anything else and the block is left as the template has it.)
  if (inside.some((i) => !isStep(i) && !calleeOf(w.view, i))) return;
  const each = block.each!;
  // (P-116: kept under another name — `as` — when this one is a name the routine already has; the steps inside follow.)
  const item = as?.item ?? each.item;
  const kept = as?.list ?? each.list;
  const renamed = (name: string) => (nameKey(name) === nameKey(each.item) ? item : nameKey(name) === nameKey(each.list) ? kept : name);
  const reworded = (text: string) => renameIn(renameIn(text, nameKey(each.item), item), nameKey(each.list), kept);
  const rows = itemsOf(w.view, root);
  /** The rows that stood before it, nearest first: the new block goes after the first of them still there. */
  const before = rows.slice(0, rows.findIndex((i) => i.id === had.row.id)).reverse();
  w.edit(root, { kind: 'remove', item: had.row.id });
  for (const i of itemsOf(w.view, root)) for (const input of inputsReading(w.view, i, list)) w.edit(root, { kind: 'bind', item: i.id, input, to: { typed: joinItems(items) } });
  // (P-116: a step after it that read the list — readable only inside the block once kept — says "the <list>".)
  sayAs(w, root, list, `the ${list}`);
  for (const i of itemsOf(w.view, root)) if (gives(w.view, i, list)) w.edit(root, { kind: 'remove', item: i.id });
  const at = before.find((b) => itemsOf(w.view, root).some((i) => i.id === b.id))?.id ?? null;
  if (!w.edit(root, { kind: 'addEach', item, list: kept, own: 'kept', after: at })) return;
  const made = eachOver(w.view, root, kept);
  if (!made) return;
  w.edit(made.block, { kind: 'keptList', items });
  for (const i of inside) {
    const last = () => itemsOf(w.view, made.block).at(-1)!;
    const slot = slotOf(i);
    const callee = calleeOf(w.view, i);
    if (slot) w.edit(made.block, { kind: 'addSlot', name: renamed(slot) });
    else if (callee) {
      if (!w.edit(made.block, { kind: 'addCall', routine: callee })) continue;
      const row = last();
      for (const b of bindingsOf(i)) w.edit(made.block, { kind: 'bind', item: row.id, input: b.input, to: 'typed' in b ? { typed: b.typed } : 'name' in b ? { name: renamed(b.name) } : { ask: true } });
    } else if (isStep(i)) {
      if (!w.edit(made.block, { kind: 'addStep', text: reworded(i.text) })) continue;
      const out = outOf(i);
      if (out) w.edit(made.block, { kind: 'gives', item: last().id, name: renamed(out) });
    }
  }
}

/** A start's own aim, fixed for this routine: the steps that read it say "it" (B-19 journey 4: never a name in braces). */
const sayIt = (w: Into, root: Id, aim: string) => sayAs(w, root, aim, 'it');
/** The steps of `seq` that read `name` say `words` in its place, the rest of their words as they were. */
function sayAs(w: Into, seq: Id, name: string, words: string) {
  for (const i of itemsOf(w.view, seq)) {
    if (!isStep(i) || slotOf(i) || !parseWords(i.text).some((p) => p.kind === 'name' && p.key === nameKey(name))) continue;
    const text = parseWords(i.text)
      .map((p) => (p.kind === 'text' ? literal(p.text) : p.key === nameKey(name) ? literal(words) : p.raw))
      .join('');
    w.edit(seq, { kind: 'reword', item: i.id, text });
  }
}

export type Composed = (DraftResult & { ok: true; routineId: Id; name: string }) | (DraftResult & { ok: false });

/**
 * A start chosen: its template copied under the name made from what was typed, its draft begun, and what is fixed for
 * this routine said ("it") — one write, for the store to keep with one Undo. Refused as Copy is (`same-name`: a name in
 * use, nothing written; `empty`: nothing typed).
 */
export function beginCompose(data: Data, start: StartKey, typed: string, env: Env): Composed {
  const s = startOf(start);
  const name = composedName(start, typed);
  if (!name) return { ok: false, data, reason: 'empty' };
  const c = copyFromLibrary(data, s.lib, env, { words: name });
  if (!c.ok || !c.routineId) return { ok: false, data, reason: c.reason ?? 'cannot' };
  const copied = start === 'find' ? leadsElsewhere(c.data, c.routineId, env) : c.data;
  if (!copied) return { ok: false, data, reason: 'cannot' };
  const b = beginDraft(copied, c.routineId, env);
  if (!b.ok) return b;
  const w = new Into(b.data, c.routineId, env);
  // (Decide: what was typed is the decision, given as words to what reads it — never asked again when run.)
  const object = startObject(start, typed);
  if (start === 'decide' && object) fixValue(w, c.routineId, 'decision', object, false);
  if (s.aim && (start !== 'decide' || object)) sayIt(w, c.routineId, s.aim);
  if (w.failed) return w.failed as DraftResult & { ok: false };
  return { ok: true, data: w.data, view: w.view, routineId: c.routineId, name };
}

/**
 * One answer into the routine's draft (B-19 journey 4): the template step that would have asked for it replaced by the
 * person's words, a list kept in the routine. Nothing typed: nothing changes. Refused whole if any edit is (then nothing
 * is written).
 */
/**
 * P-118 (the wizard's Back): `from` — the draft's length when this question was first answered: the draft is taken back
 * to it first (that answer and every one after it go), in the same write, so an answer changed after Back replaces the
 * one it had and a list is never added twice.
 */
export function composeAnswer(data: Data, rootId: Id, start: StartKey, ask: Ask['key'], text: string, env: Env, from?: number): DraftResult {
  if (from !== undefined) {
    const back = draftBackTo(data, rootId, from);
    if (!back.ok) return back;
    data = back.data;
  }
  const w = new Into(data, rootId, env);
  const one = typedLine(text);
  const lines = linesOf(text);
  if (start === 'make') {
    if (ask === 'for' && one) answerStep(w, rootId, 'brief', one, madeThing(readRoutine(w.view, rootId)?.words ?? '') ?? 'it');
    if (ask === 'done' && lines.length) fixValue(w, rootId, 'standard', joinItems(lines));
    if (ask === 'ways' && lines.length) keepList(w, rootId, 'options', lines);
    // "Pick one now": no trying each — straight to Choose, which already has the options.
    if (ask === 'try' && one === 'one') {
      const each = eachOver(w.view, rootId, 'options');
      if (each && readRoutine(w.view, each.block)?.each?.kept) w.edit(rootId, { kind: 'remove', item: each.row.id });
    }
  }
  if (start === 'work' && (ask === 'first' || ask === 'after')) keepList(w, rootId, 'steps', ask === 'first' ? (one ? [one] : []) : lines);
  if (start === 'learn') {
    if (ask === 'aim' && one) answerFirst(w, rootId, one);
    for (const [key, list] of [['parts', 'parts'], ['topics', 'topics']] as const) {
      if (ask !== key) continue;
      const seq = seqOfEach(w.view, rootId, list);
      if (lines.length && seq) keepList(w, seq, list, lines);
      else if (!lines.length) dropPart(w, rootId, list);
    }
    if (ask === 'more' && one === 'all') dropAdjust(w, rootId, 'parts');
  }
  if (start === 'find') {
    if (ask === 'guess' && one) answerFirst(w, rootId, one);
    // (Kept as {places}: the call to Find out more hands back a {sources} of its own, so that name is the routine's already.)
    if (ask === 'sources' && lines.length) keepList(w, rootId, 'sources', lines, PLACES);
    if (ask === 'more' && one === 'all') dropAdjust(w, rootId, PLACES.list);
  }
  if (start === 'decide' && (ask === 'options' || ask === 'tests') && lines.length) {
    inlineWeigh(w, rootId);
    fixValue(w, rootId, ask, joinItems(lines));
    // (The options typed are the choice stated: the step that would have asked for them goes.)
    if (ask === 'options') {
      const step = itemsOf(w.view, rootId).find((i): i is { id: Id; text: string } => isStep(i) && !slotOf(i) && outOf(i) === undefined);
      if (step && /^State it as a choice\b/.test(step.text)) w.edit(rootId, { kind: 'remove', item: step.id });
    }
  }
  if (w.failed) return w.failed;
  return { ok: true, data: w.data, view: w.view, routineId: rootId };
}

/** What Continue says it added, for a screen reader (B-19 edges: "Added 3 parts"). '' for nothing. */
const COUNTED: Partial<Record<Ask['key'], [one: string, more: string]>> = {
  done: ['thing done means', 'things done means'],
  ways: ['way', 'ways'],
  parts: ['part', 'parts'],
  topics: ['topic', 'topics'],
  sources: ['place to look', 'places to look'],
  options: ['option', 'options'],
  tests: ['thing that matters', 'things that matter'],
};
/** What Continue left out (P-116): the part an empty answer takes away. */
const LEFT_OUT: Partial<Record<Ask['key'], string>> = { parts: 'Practise', topics: 'Study' };
export function addedWords(ask: Ask, text: string): string {
  if (ask.choices) return '';
  if (!ask.lines) return typedLine(text) ? `Added “${typedLine(text)}”` : '';
  const n = linesOf(text).length;
  const [one, more] = COUNTED[ask.key] ?? ['step', 'steps'];
  if (!n) return ask.leavesOut && LEFT_OUT[ask.key] ? `Left out ${LEFT_OUT[ask.key]}` : '';
  return `Added ${n} ${n === 1 ? one : more}`;
}

// ───────── P-118: the wizard (New as one full-screen flow of screens) ─────────

/** The start a library template is (its Copy… goes through the wizard on that start), if it is one. */
export const startOfLib = (libId: Id): Start | undefined => STARTS.find((s) => s.lib === libId);
/** What the wizard's field starts with for a template's Copy…: its own stem ("Learn "), or nothing (Decide, Work it out). */
export const templateStem = (s: Start): string => library().defs.find((d) => d.id === s.lib)?.template?.stem ?? '';

/**
 * The questions the wizard shows for `start`, in order (indexes into its asks), given the answers typed so far (by
 * index): a follow-up is shown only once the answer before it holds a list (as `nextAsk` goes) — one not answered yet
 * holds none, so its follow-up comes into the count as the list is typed.
 */
export function shownAsks(start: Start, answers: Readonly<Record<number, string | undefined>>): number[] {
  const out: number[] = [];
  start.asks.forEach((a, i) => {
    if (!a.choices || linesOf(answers[i - 1] ?? '').length) out.push(i);
  });
  return out;
}

/**
 * The wizard's plain dots (the owner: "Plain dots"): one per screen — the first ("What do you want to do?"), each
 * question shown, and the review — and which is this one (0-based). `at`: 'new' (the first screen), an ask's index, or
 * 'review'. `spoken`: for a screen reader only, "Question 2 of 4" (the review: "Review"); never shown.
 */
export function wizardDots(start: Start, answers: Readonly<Record<number, string | undefined>>, at: 'new' | 'review' | number): { total: number; current: number; spoken: string } {
  const shown = shownAsks(start, answers);
  // (A screen the count does not hold — a follow-up reached and then its list cleared — still has its own dot.)
  if (typeof at === 'number' && !shown.includes(at)) {
    shown.push(at);
    shown.sort((a, b) => a - b);
  }
  const questions = 1 + shown.length;
  const total = questions + 1;
  const current = at === 'new' ? 0 : at === 'review' ? total - 1 : 1 + shown.indexOf(at);
  return { total, current, spoken: at === 'review' ? 'Review' : `Question ${current + 1} of ${questions}` };
}

/** One row of the review screen, in plain words: no braces, no "gives". */
export interface ReviewRow {
  depth: number;
  kind: PreviewRow['kind'];
  words: string;
  /** A call: the words it was given, as typed ("with 12 pages and printed as tests"). */
  with?: string[];
}

const DETERMINERS = new Set(['the', 'a', 'an', 'each', 'this', 'that', 'your', 'my', 'every']);
/** A step's words with each `{name}` read as "the name" (or just "name" after "the", "each", …); literal braces single. */
export function plainWords(text: string): string {
  let out = '';
  for (const p of parseWords(text)) {
    if (p.kind === 'text') out += p.text;
    else {
      const before = out.trimEnd().split(/\s+/).pop()?.toLowerCase() ?? '';
      out += DETERMINERS.has(before) ? p.name : `the ${p.name}`;
    }
  }
  return out;
}

/**
 * P-118: the routine as it stands (its draft), as the wizard's last screen reads it ("So far" became this review): the
 * library preview's rows in plain words — a step's names as words, a for each as "For each <item>", a routine row as
 * "the <name>", a call with only the words typed into it.
 */
export function reviewRows(view: Data, routineId: Id): ReviewRow[] {
  return libraryPreview(routineId, { data: view, defs: [] }).map((r) => {
    const base = { depth: r.depth, kind: r.kind };
    if (r.kind === 'step') return { ...base, words: plainWords(r.words) };
    if (r.kind === 'each') return { ...base, words: r.words.replace(/\s+in\s+\{[^{}]*\}\s*$/, '') };
    if (r.kind === 'slot') return { ...base, words: plainWords(r.words) };
    if (r.kind === 'call') {
      const typed = (r.with ?? []).filter((w) => !/[{}]/.test(w));
      return { ...base, words: r.words, ...(typed.length && { with: typed }) };
    }
    return { ...base, words: r.words };
  });
}
