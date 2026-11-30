/**
 * P-114 (B-19 slice 1): the composer's domain — the starts, the mark, and what each answer does to the routine. One test
 * (or more) per *Done when* line that the domain decides; the screens' lines are in e2e/go-composer.spec.ts. Expected
 * values come from B-19 (journeys 1, 2, 2a, 4, 5) and the library's own words — never from running the code.
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { fromBackup, toBackup } from './backup';
import { addedWords, beginCompose, composeAnswer, linesOf, markStart, nextAsk, plainWords, reviewRows, shownAsks, STARTS, startOf, StartKey, startOfLib, templateStem, wizardDots } from './composer';
import { cancelDraft, draftBackTo, draftData, draftLength, draftOf, saveDraft } from './draft';
import { libraryPreview } from './library';
import { bindingsOf, callIO, Env, isRef, Item, readRoutine, readRun, routineNamed, runVerb } from './run';
import { runnerView } from './runView';
import { Data, emptyData, Id } from './types';

const T0 = Date.UTC(2026, 10, 28, 12, 0, 0);
let n = 0;
beforeEach(() => {
  n = 0;
});
const env = (): Env => ({ now: new Date(T0 + 1000 * n).toISOString(), id: () => `c${++n}` });

/** A start chosen with these words, then these answers, in order; the data, the routine's id and its name. */
function compose(start: StartKey, typed: string, answers: [key: string, text: string][] = [], data: Data = emptyData()) {
  const b = beginCompose(data, start, typed, env());
  expect(b.ok, `begin refused: ${!b.ok && b.reason}`).toBe(true);
  if (!b.ok) throw new Error('refused');
  let d = b.data;
  for (const [key, text] of answers) {
    const r = composeAnswer(d, b.routineId, start, key as never, text, env());
    expect(r.ok, `${key} refused: ${!r.ok && r.reason}`).toBe(true);
    d = r.data;
  }
  return { d, id: b.routineId, name: b.name };
}
/** The routine as its draft shows it: one line per row (as the composer's "So far" and the library preview draw it). */
const lines = (d: Data, id: Id) =>
  libraryPreview(id, { data: draftData(d, id), defs: [] }).map((r) => `${'  '.repeat(r.depth)}${r.kind === 'item' ? '· ' : ''}${r.words}${r.gives ? ` >${r.gives}` : ''}${r.with?.length ? ` [${r.with.join('; ')}]` : ''}`);
/** Saved (Save), the routine as a backup reads it back: the import check passes and nothing is lost. */
const savedAndValid = (d: Data, id: Id): Data => {
  const s = saveDraft(d, id, env());
  expect(s.ok, `save refused: ${!s.ok && s.reason}`).toBe(true);
  const back = fromBackup(toBackup(s.data));
  expect(back.routines[id]).toEqual(JSON.parse(JSON.stringify(s.data.routines[id])));
  return s.data;
};
let ended = false;
/** Started and taken Next by Next (at most `max` presses): the steps it showed; `ended` says whether it reached its end. */
const runThrough = (d: Data, id: Id, max = 200): string[] => {
  const s = runVerb(d, { kind: 'start', routineId: id }, env());
  expect(s.ok, `start refused: ${s.reason}`).toBe(true);
  let data = s.data;
  const seen: string[] = [];
  for (let k = 0; k < max; k++) {
    const v = runnerView(data, s.runId!);
    if (!v || v.status === undefined) break;
    seen.push(v.step.parts.map((p) => ('text' in p ? p.text : `{${(p as { name: string }).name}}`)).join(''));
    const nx = runVerb(data, { kind: 'next', runId: s.runId! }, env());
    if (!nx.ok) break;
    data = nx.data;
  }
  ended = !!readRun(data, s.runId!)?.endedAt;
  return seen;
};

const ZINE: [string, string][] = [
  ['for', 'so neighbours notice the street'],
  ['done', '12 pages\nprinted\nleft at five doors'],
  ['ways', 'photocopy\nrisograph\nhand-drawn'],
];

describe('the starts (B-19 journey 1, "Answered by the owner")', () => {
  it('five, in one fixed order with the owner’s lines; each is a library template', () => {
    expect(STARTS.map((s) => [s.label, s.line])).toEqual([
      ['Work it out', 'figure it out as you go'],
      ['Make it', 'something to build or finish'],
      ['Learn it', 'something to get better at'],
      ['Find out', 'a question to answer'],
      ['Decide', 'a choice to make'],
    ]);
    expect(STARTS.map((s) => s.lib)).toEqual(['lib-work-out', 'lib-make', 'lib-learn', 'lib-find-out', 'lib-decide']);
  });
  // (P-116, rewritten: was "the other three ask nothing yet" — slice 2 gives them their questions, and Make it its follow-up.)
  it('Make it (at most four) and Work it out ask; Learn it, Find out and Decide ask too (P-116)', () => {
    expect(startOf('make').asks.map((a) => a.question('a zine'))).toEqual(['What is the zine for?', 'How will you know it’s done?', 'What are a few ways you could make it?', 'Try each of these, or pick one now?']);
    expect(startOf('work').asks.map((a) => a.question('x'))).toEqual(['What’s the first small step?', 'What comes after that, if you know?']);
    for (const s of STARTS) expect(s.asks.length).toBeLessThanOrEqual(4);
    expect(['learn', 'find', 'decide'].map((k) => startOf(k as StartKey).asks.length)).toEqual([4, 3, 2]);
  });
});

describe('the mark from the first words (B-19 journey 1)', () => {
  it.each([
    ['learn to play piano', 'learn'],
    ['get better at drawing hands', 'learn'],
    ['why my mixes sound thin', 'find'],
    ['how bread rises', 'find'],
    ['find out whether creatine is safe', 'find'],
    ['is creatine safe long-term?', 'find'],
    ['decide on a flat', 'decide'],
    ['whether to take the contract job', 'decide'],
    ['contract job or stay', 'decide'],
    ['make a zine', 'make'],
    ['build a shed', 'make'],
    ['write my CV', 'make'],
    ['finish the quilt', 'make'],
    ['To build a shed', 'make'],
  ])('"%s" marks %s', (typed, key) => {
    expect(markStart(typed)).toBe(key);
  });
  it('words it does not recognise mark nothing (the sheet then fills Work it out)', () => {
    for (const t of ['a zine about my street', 'clean the car', 'Drawing practice', 'makeup routine', 'learner driver forms', 'origami', '']) expect(markStart(t), t).toBeUndefined();
  });
});

describe('a sentence and a start make a routine named from it, its lists holding the answers verbatim (Done when 1)', () => {
  it('Make it: the name, the first step in the person’s words, done and the ways kept as typed', () => {
    const { d, id, name } = compose('make', 'a zine about my street', ZINE);
    expect(name).toBe('Make a zine about my street');
    expect(readRoutine(d, id)!.words).toBe('Make a zine about my street');
    expect(lines(d, id)).toEqual([
      'so neighbours notice the street',
      'For each option in {options}',
      '  · photocopy',
      '  · risograph',
      '  · hand-drawn',
      '  Make the cheapest version of this that can be tried: {option}',
      '  Try it on someone, or on yourself',
      '  Mark the option with what it showed >options',
      'Choose [with 12 pages, printed and left at five doors as tests; with photocopy, risograph and hand-drawn as options]',
      'Find how it fails [with {choice} as plan]',
      'Build the first whole version of: {revised}',
      'Check and mend [with the first version as work; with show it to someone after each change as rule; with 12 pages, printed and left at five doors as standard]',
      'Review after doing [with the whole project as work]',
    ]);
    // The list holds each line exactly as typed.
    const block = (readRoutine(draftData(d, id), id)!.items as Item[]).map((i) => (isRef(i) ? readRoutine(draftData(d, id), i.ref) : undefined)).find((s) => s?.each)!;
    expect(block.each!.kept).toEqual(['photocopy', 'risograph', 'hand-drawn']);
  });

  it('Work it out: the first step and those after it are the list it works through, kept; its aim says "it"', () => {
    const { d, id, name } = compose('work', 'redo my CV', [
      ['first', 'list my last three jobs'],
      ['after', 'pick a template\n\n  ask Sam to read it  '],
    ]);
    expect(name).toBe('Redo my CV');
    expect(lines(d, id)).toEqual(['For each step in {steps}', '  · list my last three jobs', '  · pick a template', '  · ask Sam to read it', '  {step}', '  Adjust the list: what does that make possible >steps']);
  });

  it('the person’s words are never rewritten: braces stay words (stored as literal braces), "my" stays "my"', () => {
    const { d, id } = compose('make', 'a zine about my street', [['for', 'for my {street} friends']]);
    expect(lines(d, id)[0]).toBe('for my {{street}} friends');
    expect(runThrough(savedAndValid(d, id), id)[0]).toBe('for my {street} friends');
  });

  it('a start’s aim, fixed for this routine, says "it" before anything is answered (never a name in braces)', () => {
    const { d, id } = compose('work', 'redo my CV');
    expect(lines(d, id)[0]).toBe('List the first steps toward it >steps');
  });
});

describe('Skip at any question leaves a valid routine (Done when 2)', () => {
  const cases: [StartKey, string, [string, string][]][] = [
    ['make', 'a zine about my street', ZINE],
    ['work', 'redo my CV', [
      ['first', 'list my last three jobs'],
      ['after', 'pick a template\nask Sam to read it'],
    ]],
  ];
  for (const [start, typed, answers] of cases)
    for (let k = 0; k <= answers.length; k++)
      it(`${start}, skipped after ${k} answer(s): it saves, reads back through the import check, and runs to its end`, () => {
        const { d, id } = compose(start, typed, answers.slice(0, k));
        const saved = savedAndValid(d, id);
        const steps = runThrough(saved, id);
        expect(steps.length).toBeGreaterThan(0);
        expect(ended, 'the run reached its end').toBe(true);
      });

  it('an empty answer (Continue with nothing typed) changes nothing: the part stays as the template has it', () => {
    const a = compose('make', 'a zine');
    const b = composeAnswer(a.d, a.id, 'make', 'done', '  \n ', env());
    expect(b.ok && b.data).toBe(a.d);
  });

  // (P-116, rewritten: the title said "(no questions yet)"; the test is unchanged — with nothing answered they are their template.)
  it('Learn it, Find out and Decide, nothing answered, are their template under the name, in Edit', () => {
    for (const [start, typed, name] of [
      ['learn', 'play piano', 'Learn to play piano'],
      ['find', 'why my mixes sound thin', 'Find out why my mixes sound thin'],
      ['decide', 'whether to take the contract job', 'Decide whether to take the contract job'],
    ] as const) {
      const { d, id } = compose(start, typed);
      expect(readRoutine(d, id)!.words).toBe(name);
      expect(draftOf(d, id)).toBeDefined();
      savedAndValid(d, id);
    }
  });
});

describe('it ends in Plan, in Edit, the answers an unsaved draft (P-115)', () => {
  it('the copy is saved; every answer is the draft’s — Cancel leaves the template’s steps, Save keeps the answers', () => {
    const { d, id } = compose('make', 'a zine about my street', ZINE);
    // Saved: the template as copied, in the library's words.
    expect((readRoutine(d, id)!.items[0] as { text: string }).text).toBe('State who it is for and what it should do for them');
    expect(draftOf(d, id)!.log.length).toBeGreaterThan(0);
    const cancelled = cancelDraft(d, id);
    expect(cancelled.ok && (readRoutine(cancelled.data, id)!.items[0] as { text: string }).text).toBe('State who it is for and what it should do for them');
    const saved = saveDraft(d, id, env());
    expect(saved.ok && (readRoutine(saved.data, id)!.items[0] as { text: string }).text).toBe('so neighbours notice the street');
  });

  it('a name in use is refused before anything is made (nothing written)', () => {
    const first = compose('make', 'a zine');
    const again = beginCompose(first.d, 'make', 'make a zine', env());
    expect(again.ok).toBe(false);
    expect(!again.ok && again.reason).toBe('same-name');
    expect(again.data).toBe(first.d);
    expect(beginCompose(emptyData(), 'make', '   ', env())).toMatchObject({ ok: false, reason: 'empty' });
  });

  it('it is made through Copy: what the template calls comes too, the person’s own by name used', () => {
    const { d } = compose('make', 'a zine');
    for (const n of ['Say what done is', 'Gather options', 'Choose', 'Check and mend']) expect(routineNamed(d, n), n).toBeDefined();
  });

  it('a call the answer fixed is given the words, by name nowhere (it asks nothing when run)', () => {
    const { d, id } = compose('make', 'a zine', [['done', 'printed']]);
    const view = draftData(d, id);
    const check = (readRoutine(view, id)!.items as Item[]).find((i) => isRef(i) && readRoutine(view, i.ref)?.words === 'Check and mend')!;
    expect(bindingsOf(check)).toContainEqual({ input: 'standard', typed: 'printed' });
  });
});

describe('Continue says what it added (B-19 edges)', () => {
  it('a count for a list, the words for one thing, nothing for nothing', () => {
    const [, done, ways] = startOf('make').asks;
    expect(addedWords(ways, 'a\nb\nc')).toBe('Added 3 ways');
    expect(addedWords(done, 'printed')).toBe('Added 1 thing done means');
    expect(addedWords(startOf('make').asks[0], ' for the street ')).toBe('Added “for the street”');
    expect(addedWords(startOf('work').asks[1], '')).toBe('');
    expect(linesOf('a\r\n\n b ,c\n')).toEqual(['a', 'b ,c']);
  });
});

// ───────── P-116 (B-19 slice 2): Learn it, Find out, Decide, and the plain follow-ups ─────────
// Expected values come from B-19 (its table of questions, journeys 2a, 3 and 4), the roadmap's P-116 *Done when* and the
// library's own words — never from running the code.

const view = (d: Data, id: Id) => draftData(d, id);
/**
 * Started and taken to its end as a person would with nothing typed: into every call (Step in), each In any order part
 * taken up in turn, Next otherwise. The steps it showed; `ended` says whether it reached its end.
 */
const runAll = (d: Data, id: Id, max = 600): string[] => {
  const s = runVerb(d, { kind: 'start', routineId: id }, env());
  expect(s.ok, `start refused: ${s.reason}`).toBe(true);
  let data = s.data;
  const seen: string[] = [];
  for (let k = 0; k < max; k++) {
    const v = runnerView(data, s.runId!);
    if (!v || v.status === undefined) break;
    seen.push(v.step.parts.map((p) => ('text' in p ? p.text : `{${(p as { name: string }).name}}`)).join(''));
    const verb = v.choose?.take
      ? { kind: 'part' as const, runId: s.runId!, level: v.choose.level, part: v.choose.take.part }
      : v.step.kind === 'routine' && !seen.slice(0, -1).includes(seen.at(-1)!)
        ? { kind: 'stepIn' as const, runId: s.runId! }
        : { kind: 'next' as const, runId: s.runId! };
    let r = runVerb(data, verb, env());
    if (!r.ok && verb.kind !== 'next') r = runVerb(data, { kind: 'next', runId: s.runId! }, env());
    if (!r.ok) break;
    data = r.data;
  }
  ended = !!readRun(data, s.runId!)?.endedAt;
  return seen;
};
/** What the routine asks for when it runs (the names nothing in it gives), as a call would see it. */
const asksWhenRun = (d: Data, id: Id) => callIO(view(d, id), id).asks.map((a) => a.toLowerCase());
/** The In any order block's parts, by their words. */
const partsIn = (d: Data, id: Id) => lines(d, id).filter((l) => /^ {2}\S/.test(l) && !l.startsWith('   '));

describe('P-116: each start asks its questions (B-19 table; Done when 1)', () => {
  it('word for word, in order, a follow-up only as a pair of answers', () => {
    const asked = (k: StartKey, typed: string) => startOf(k).asks.map((a) => (a.choices ? `${a.question(typed)} [${a.choices.map((c) => c.label).join(' · ')}]` : a.question(typed)));
    expect(asked('learn', 'drawing hands')).toEqual([
      'What do you want to be able to do?',
      'What parts of drawing hands could you practise on their own?',
      'Is that all of them, or will you find more as you go? [That’s all · I’ll find more]',
      'Is there anything to study as well?',
    ]);
    expect(asked('find', 'why my mixes sound thin')).toEqual(['What do you think the answer is?', 'Where would you look first?', 'Is that all of them, or will you find more as you go? [That’s all · I’ll find more]']);
    expect(asked('decide', 'whether to take the contract job')).toEqual(['What are you choosing between?', 'What matters to you in this choice?']);
    expect(asked('make', 'a zine').at(-1)).toBe('Try each of these, or pick one now? [Try each · Pick one now]');
    // Learn's second question carries a short subject, and is plain where it cannot (B-19 journey 2a).
    expect(startOf('learn').asks[1].question('play piano')).toBe('What parts could you practise on their own?');
  });

  it('a follow-up is asked only when the answer before it held a list', () => {
    const learn = startOf('learn');
    expect(nextAsk(learn, 1, 'proportions\nfingers')).toBe(2);
    expect(nextAsk(learn, 1, '  \n')).toBe(3);
    expect(nextAsk(learn, 2, '')).toBe(3);
    expect(nextAsk(startOf('find'), 1, '')).toBe(3);
    expect(nextAsk(startOf('make'), 2, '')).toBe(4);
  });
});

describe('P-116: Learn it', () => {
  const ANSWERS: [string, string][] = [
    ['aim', 'draw a hand from memory'],
    ['parts', 'proportions\nfingers'],
    ['more', 'more'],
    ['topics', 'anatomy of the hand'],
  ];
  it('the aim is the first step; the parts and the topics are the lists Practise and Study go through, verbatim', () => {
    const { d, id, name } = compose('learn', 'drawing hands', ANSWERS);
    expect(name).toBe('Learn drawing hands');
    expect(lines(d, id)).toEqual([
      'draw a hand from memory',
      'In any order',
      '  Practise',
      '    For each part in {parts}',
      '      · proportions',
      '      · fingers',
      '      Practise at the edge [with {part} as subject]',
      '      Add what you still can’t do, from {faults} >parts',
      '  Study',
      '    For each topic in {topics}',
      '      · anatomy of the hand',
      '      Find one good source on {topic}',
      '      Recall before you look [with that source as material]',
      '      Note what to practise next, from {faults}',
      '  Use it',
      '    For each piece in {pieces}',
      '      Make it for real, start to finish: {piece}',
      '      Review after doing [with {piece} as work]',
    ]);
  });

  it('"Learn it" with no topics typed makes a routine with no Study part (Done when 4)', () => {
    const { d, id } = compose('learn', 'drawing hands', [...ANSWERS.slice(0, 3), ['topics', '']]);
    expect(partsIn(d, id)).toEqual(['  Practise', '  Use it']);
    expect(lines(d, id).join('\n')).not.toContain('topic');
    const saved = savedAndValid(d, id);
    runAll(saved, id);
    expect(ended, 'the run reached its end').toBe(true);
  });

  it('an empty answer leaves its part out: no parts typed, no Practise (Done when 3)', () => {
    const { d, id } = compose('learn', 'drawing hands', [['aim', 'draw a hand'], ['parts', ' \n ']]);
    expect(partsIn(d, id)).toEqual(['  Study', '  Use it']);
  });

  it('"I’ll find more" keeps the step that adjusts the list; "That’s all" leaves the list as typed (Done when 2)', () => {
    const more = compose('learn', 'drawing hands', ANSWERS.slice(0, 3));
    expect(lines(more.d, more.id)).toContain('      Add what you still can’t do, from {faults} >parts');
    const all = compose('learn', 'drawing hands', [...ANSWERS.slice(0, 2), ['more', 'all']]);
    expect(lines(all.d, all.id).filter((l) => l.includes('>parts'))).toEqual([]);
    expect(lines(all.d, all.id).slice(3, 7)).toEqual(['    For each part in {parts}', '      · proportions', '      · fingers', '      Practise at the edge [with {part} as subject]']);
    for (const r of [more, all]) savedAndValid(r.d, r.id);
  });
});

describe('P-116: Find out', () => {
  const ANSWERS: [string, string][] = [
    ['guess', 'the low end is cut'],
    ['sources', 'a mixing book\nthe forum'],
  ];
  it('the question is what was typed: the steps say "it", and it is never asked when run (Done when 5)', () => {
    const { d, id, name } = compose('find', 'why my mixes sound thin');
    expect(name).toBe('Find out why my mixes sound thin');
    expect(lines(d, id).join('\n')).not.toContain('{question}');
    expect(asksWhenRun(d, id)).not.toContain('question');
    const saved = savedAndValid(d, id);
    expect(asksWhenRun(saved, id)).not.toContain('question');
  });

  it('its guess is the first step; where to look first is the list it goes through, verbatim; each lead is found out by Find out more', () => {
    const { d, id } = compose('find', 'why my mixes sound thin', [...ANSWERS, ['more', 'more']]);
    expect(lines(d, id)).toEqual([
      'the low end is cut',
      'Find what bears on it',
      'For each place in {places}',
      '  · a mixing book',
      '  · the forum',
      '  Check a source [with {place} as source]',
      '  Mark it with how far to trust it: {trust} >places',
      'List the questions this raises >leads',
      'For each lead in {leads}',
      '  Find out more [with {lead} as question]',
      'State the answer to it, from the sources and what the leads gave >answer',
    ]);
    // Find out more is the library's template, calling itself as the library's does: a lead's own leads go there too.
    const more = routineNamed(d, 'Find out more')!;
    expect(callIO(d, more.id).asks).toContain('question');
    expect(lines(d, more.id)).toContain('  Find out more [with {lead} as question]');
    runAll(savedAndValid(d, id), id);
    expect(ended).toBe(true);
  });

  it('"That’s all" leaves the places as typed: nothing in the loop changes the list (Done when 2)', () => {
    const { d, id } = compose('find', 'why my mixes sound thin', [...ANSWERS, ['more', 'all']]);
    expect(lines(d, id).slice(2, 6)).toEqual(['For each place in {places}', '  · a mixing book', '  · the forum', '  Check a source [with {place} as source]']);
    expect(lines(d, id).filter((l) => l.includes('>places'))).toEqual([]);
  });

  it('the person’s own "Find out more" is used when it asks for a question; a second Find out reuses the first one’s', () => {
    const first = compose('find', 'why my mixes sound thin');
    const again = compose('find', 'how bread rises', [], first.d);
    expect(Object.values(again.d.routines).filter((r) => r.named && r.words === 'Find out more')).toHaveLength(1);
  });
});

describe('P-116: Decide', () => {
  it('the decision is what was typed, given as words; the options and what matters are given to Choose (Done when 5)', () => {
    const { d, id, name } = compose('decide', 'whether to take the contract job', [
      ['options', 'take the contract job\nstay where I am'],
      ['tests', 'money\ntime with family'],
    ]);
    expect(name).toBe('Decide whether to take the contract job');
    expect(lines(d, id).slice(0, 2)).toEqual(['Choose [with take the contract job and stay where I am as options; with money and time with family as tests]', 'In any order']);
    expect(asksWhenRun(d, id)).toEqual([]);
    runAll(savedAndValid(d, id), id);
    expect(ended).toBe(true);
  });

  it('nothing answered: the decision still comes from what was typed — never asked when run', () => {
    const { d, id } = compose('decide', 'whether to take the contract job');
    expect(lines(d, id).slice(0, 2)).toEqual(['State it as a choice between things you can do', 'Weigh the options [with whether to take the contract job as decision]']);
    expect(asksWhenRun(d, id)).not.toContain('decision');
  });

  it('only what matters typed: the options are still gathered, from the decision', () => {
    const { d, id } = compose('decide', 'whether to take the contract job', [['options', ''], ['tests', 'money']]);
    expect(lines(d, id).slice(0, 3)).toEqual(['State it as a choice between things you can do', 'Gather options [with whether to take the contract job as problem]', 'Choose [with money as tests]']);
    expect(asksWhenRun(d, id)).toEqual([]);
  });
});

describe('P-116: Make it’s follow-up, "Try each of these, or pick one now?" (B-19 journey 3)', () => {
  it('Try each keeps the for each over the options; Pick one now goes straight to Choose', () => {
    const each = compose('make', 'a zine about my street', [...ZINE, ['try', 'each']]);
    expect(lines(each.d, each.id)[1]).toBe('For each option in {options}');
    const one = compose('make', 'a zine about my street', [...ZINE, ['try', 'one']]);
    expect(lines(one.d, one.id).slice(0, 2)).toEqual(['so neighbours notice the street', 'Choose [with 12 pages, printed and left at five doors as tests; with photocopy, risograph and hand-drawn as options]']);
    runAll(savedAndValid(one.d, one.id), one.id);
    expect(ended).toBe(true);
  });
});

describe('P-116: answers read naturally through the template’s steps (slice 1, decision 3)', () => {
  it('Make it, only what it is for answered: done and the options are worked out for the thing typed, not the purpose', () => {
    const { d, id } = compose('make', 'a zine about my street', [['for', 'so neighbours notice the street']]);
    expect(lines(d, id).slice(0, 3)).toEqual(['so neighbours notice the street', 'Say what done is [with a zine about my street as work]', 'Gather options [with a zine about my street as problem]']);
    const s = runAll(savedAndValid(d, id), id);
    expect(s).toContain('List what must be true for a zine about my street to be done');
    expect(s).toContain('List every option for a zine about my street that comes, judging none');
    expect(s.join('\n')).not.toContain('so neighbours notice the street for it');
  });
  it('a thing that cannot be said back is "it"', () => {
    const { d, id } = compose('make', 'build a shed', [['for', 'storage']]);
    expect(lines(d, id)[1]).toBe('Say what done is [with it as work]');
    expect(runAll(savedAndValid(d, id), id)).toContain('List what must be true for it to be done');
  });
});

describe('P-116: Skip at any question of the new starts leaves a valid routine', () => {
  const cases: [StartKey, string, [string, string][]][] = [
    ['learn', 'drawing hands', [['aim', 'draw a hand'], ['parts', 'fingers'], ['more', 'all'], ['topics', 'anatomy']]],
    ['find', 'why my mixes sound thin', [['guess', 'the low end'], ['sources', 'the forum'], ['more', 'all']]],
    ['decide', 'whether to move', [['options', 'move\nstay'], ['tests', 'cost']]],
  ];
  for (const [start, typed, answers] of cases)
    for (let k = 0; k <= answers.length; k++)
      it(`${start}, skipped after ${k} answer(s): it saves, reads back through the import check, and runs to its end`, () => {
        const { d, id } = compose(start, typed, answers.slice(0, k));
        runAll(savedAndValid(d, id), id);
        expect(ended, 'the run reached its end').toBe(true);
      });
});

describe('P-116: Continue says what it added, or left out', () => {
  it('counts in the question’s words; a left-out part by name; a follow-up says nothing', () => {
    const [, parts, more, topics] = startOf('learn').asks;
    expect(addedWords(parts, 'a\nb')).toBe('Added 2 parts');
    expect(addedWords(topics, 'a')).toBe('Added 1 topic');
    expect(addedWords(topics, '')).toBe('Left out Study');
    expect(addedWords(parts, ' ')).toBe('Left out Practise');
    expect(addedWords(more, 'all')).toBe('');
    expect(addedWords(startOf('find').asks[1], 'a\nb')).toBe('Added 2 places to look');
    expect(addedWords(startOf('decide').asks[0], 'a\nb')).toBe('Added 2 options');
    expect(addedWords(startOf('decide').asks[1], 'a\nb')).toBe('Added 2 things that matter');
    expect(addedWords(startOf('find').asks[0], 'the low end')).toBe('Added “the low end”');
  });
});

// ───────── P-118: the wizard ─────────

describe('P-118: Back through the wizard — an answer changed after Back replaces the one it had', () => {
  /** A start, then answers: each `[key, text, from?]` — `from` the draft's length when that question was first answered. */
  function walk(start: StartKey, typed: string, steps: [key: string, text: string, from?: number][]) {
    const b = beginCompose(emptyData(), start, typed, env());
    if (!b.ok) throw new Error('refused');
    let d = b.data;
    const marks: number[] = [];
    for (const [key, text, from] of steps) {
      marks.push(draftLength(d, b.routineId));
      const r = composeAnswer(d, b.routineId, start, key as never, text, env(), from);
      expect(r.ok, `${key} refused: ${!r.ok && r.reason}`).toBe(true);
      d = r.data;
    }
    return { d, id: b.routineId, marks };
  }
  const keptOf = (d: Data, id: Id) =>
    Object.values(draftData(d, id).routines)
      .map((r) => (r.each as { kept?: string[] } | undefined)?.kept)
      .filter(Boolean);

  it('Make it: the ways answered, Back, answered again — the kept list holds the new answer once, never both', () => {
    const first = walk('make', 'a zine', [ZINE[0], ZINE[1], ZINE[2]]);
    expect(keptOf(first.d, first.id)).toEqual([['photocopy', 'risograph', 'hand-drawn']]);
    // Back to the ways (its mark: the draft's length when it was first answered) and changed.
    const again = composeAnswer(first.d, first.id, 'make', 'ways', 'stencil\nphotocopy', env(), first.marks[2]);
    expect(again.ok).toBe(true);
    expect(keptOf(again.data, first.id)).toEqual([['stencil', 'photocopy']]);
    // And the same answer written again (Continue without a change, after Back): one list, as it was.
    const same = composeAnswer(first.d, first.id, 'make', 'ways', ZINE[2][1], env(), first.marks[2]);
    expect(lines(same.data, first.id)).toEqual(lines(first.d, first.id));
  });

  it('Back to the first question and changed: every later answer goes with it (they are asked again)', () => {
    const first = walk('make', 'a zine', [ZINE[0], ZINE[1], ZINE[2]]);
    const back = composeAnswer(first.d, first.id, 'make', 'for', 'for my friends', env(), first.marks[0]);
    expect(lines(back.data, first.id)[0]).toBe('for my friends');
    expect(keptOf(back.data, first.id)).toEqual([]);
    expect(lines(back.data, first.id).join('\n')).not.toContain('12 pages');
  });

  it('Learn it: parts left out (nothing typed), Back, then typed — Practise is back, with the parts once', () => {
    const first = walk('learn', 'drawing hands', [['aim', 'draw a hand'], ['parts', '']]);
    expect(lines(first.d, first.id).some((l) => l.trim() === 'Practise')).toBe(false);
    const back = composeAnswer(first.d, first.id, 'learn', 'parts', 'fingers\nnails', env(), first.marks[1]);
    expect(lines(back.data, first.id).filter((l) => l.trim() === 'Practise')).toHaveLength(1);
    expect(keptOf(back.data, first.id)).toEqual([['fingers', 'nails'], [], []]);
  });

  it('a follow-up answered again after Back: That’s all, then I’ll find more — the step that adjusts the list is back', () => {
    const ADJUST = 'Add what you still can’t do, from {faults} >parts';
    const first = walk('learn', 'drawing hands', [['aim', 'x'], ['parts', 'fingers\nnails'], ['more', 'all']]);
    expect(lines(first.d, first.id).some((l) => l.trim() === ADJUST)).toBe(false);
    const back = composeAnswer(first.d, first.id, 'learn', 'more', 'more', env(), first.marks[2]);
    expect(lines(back.data, first.id).filter((l) => l.trim() === ADJUST)).toHaveLength(1);
  });

  it('draftBackTo: the draft taken back to a length; already that short, as it is; it saves and reads back', () => {
    const first = walk('work', 'redo my CV', [['first', 'list my jobs'], ['after', 'pick a template']]);
    const back = draftBackTo(first.d, first.id, first.marks[1]);
    expect(back.ok).toBe(true);
    expect(keptOf(back.data, first.id)).toEqual([['list my jobs']]);
    expect(draftBackTo(back.data, first.id, first.marks[1] + 5).data).toBe(back.data);
    savedAndValid(back.data, first.id);
    expect(draftBackTo(emptyData(), 'nope', 0).ok).toBe(false);
  });
});

describe('P-118: the wizard’s dots (the owner: "Plain dots") and its screens', () => {
  it('one dot per screen — the first, each question shown, the review; a follow-up counts once its list is typed', () => {
    const learn = startOf('learn');
    // What do you want to do? · aim · parts · topics · review (the follow-up not yet: no list typed).
    expect(shownAsks(learn, {})).toEqual([0, 1, 3]);
    expect(wizardDots(learn, {}, 'new')).toEqual({ total: 5, current: 0, spoken: 'Question 1 of 4' });
    expect(wizardDots(learn, {}, 1)).toEqual({ total: 5, current: 2, spoken: 'Question 3 of 4' });
    // Parts typed as a list: "Is that all of them…?" comes into the count.
    expect(shownAsks(learn, { 1: 'fingers\nnails' })).toEqual([0, 1, 2, 3]);
    expect(wizardDots(learn, { 1: 'fingers\nnails' }, 2)).toEqual({ total: 6, current: 3, spoken: 'Question 4 of 5' });
    expect(wizardDots(learn, { 1: 'fingers\nnails' }, 'review')).toEqual({ total: 6, current: 5, spoken: 'Review' });
    // Work it out: two questions.
    expect(wizardDots(startOf('work'), {}, 'new')).toEqual({ total: 4, current: 0, spoken: 'Question 1 of 3' });
  });

  it('a template is its start: Copy… goes through the wizard on it', () => {
    expect(startOfLib('lib-learn')?.key).toBe('learn');
    expect(startOfLib('lib-decide')?.key).toBe('decide');
    expect(startOfLib('lib-work-out')?.key).toBe('work');
    expect(startOfLib('lib-recall')).toBeUndefined();
    // Its field starts with the template's own stem where it has one.
    expect(STARTS.map((s) => templateStem(s))).toEqual(['', 'Make ', 'Learn ', 'Find out ', '']);
  });

  it('the review reads in plain words — no braces, no "gives", a call with only what was typed into it', () => {
    for (const [start, typed, answers] of [
      ['make', 'a kite', []],
      ['make', 'a zine', ZINE],
      ['learn', 'drawing hands', [['aim', 'draw a hand'], ['parts', 'fingers\nnails']]],
      ['find', 'why my mixes sound thin', [['guess', 'the low end']]],
      ['decide', 'whether to move', [['options', 'move\nstay']]],
      ['work', 'redo my CV', [['first', 'list my jobs']]],
    ] as [StartKey, string, [string, string][]][]) {
      const { d, id } = compose(start, typed, answers);
      const rows = reviewRows(draftData(d, id), id);
      expect(rows.length, start).toBeGreaterThan(0);
      for (const r of rows) {
        expect(`${r.words} ${(r.with ?? []).join(' ')}`, `${start}: ${r.words}`).not.toMatch(/[{}]|\bgives\b/);
      }
    }
    const { d, id } = compose('make', 'a zine', ZINE);
    const rows = reviewRows(draftData(d, id), id);
    expect(rows[0]).toEqual({ depth: 0, kind: 'step', words: 'so neighbours notice the street' });
    expect(rows.find((r) => r.kind === 'each')?.words).toBe('For each option');
    expect(rows.find((r) => r.words.startsWith('Make the cheapest'))?.words).toBe('Make the cheapest version of this that can be tried: the option');
    expect(rows.find((r) => r.words === 'Choose')?.with).toEqual(['with 12 pages, printed and left at five doors as tests', 'with photocopy, risograph and hand-drawn as options']);
    expect(plainWords('Find one good source on {topic}')).toBe('Find one good source on the topic');
    expect(plainWords('Mark each {part} and {{x}}')).toBe('Mark each part and {x}');
  });
});
