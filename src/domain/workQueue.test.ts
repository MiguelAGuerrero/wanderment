/**
 * P-117 (owner, 2026-11-28: "I also noticed that there's no queue yet"; chose "Next step of anything", "Field at queue's
 * end", "\"Up next\" heading"; earlier: "allow for one-off tasks", "we only queue up only the leafs"): the work queue.
 * ↑ Queue puts the step that would be done next — the depth-first leaf — on home's queue with its path; a routine not
 * running starts a paused run at the end; a part of an In any order block gets a row of its own; one-off tasks are typed
 * at the queue's end; the first row not waiting is next; taking a row off never stops its run. Expected values come
 * from the roadmap's Done when and the owner's notes, never from the code.
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { tileLine } from './goText';
import { currentRun, Env, Item, queueRows, readRoutine, readRun, runVerb, Verb } from './run';
import { homeQueue, partsTree, whatChanged } from './runView';
import { myRoutines } from './routines';
import { Data, emptyData, Id, Routine } from './types';

const T0 = Date.UTC(2026, 10, 28, 9, 0, 0);
let n = 0;
let t = 0;
beforeEach(() => {
  n = 0;
  t = 0;
});
const env = (): Env => ({ now: new Date(T0 + 60_000 * t++).toISOString(), id: () => `x${++n}` });
const run = (d: Data, verb: Verb) => runVerb(d, verb, env());
const ok = (d: Data, verb: Verb): Data => {
  const r = run(d, verb);
  expect(r.ok, `${JSON.stringify(verb)} refused: ${r.reason}`).toBe(true);
  return r.data;
};
const step = (id: string, text = id): Item => ({ id, text });
const seq = (id: string, words: string, items: Item[], extra: Record<string, unknown> = {}): Routine => ({ id, words, named: true, createdAt: '2026-11-01T00:00:00.000Z', items, ...extra });
const world = (...ss: Routine[]): Data => ({ ...emptyData(), routines: Object.fromEntries(ss.map((s) => [s.id, s])) });
const started = (d: Data, routineId: Id): { d: Data; id: Id } => {
  const r = run(d, { kind: 'start', routineId });
  expect(r.ok).toBe(true);
  return { d: ok(r.data, { kind: 'pause', runId: r.runId! }), id: r.runId! };
};
const rows = (d: Data) => homeQueue(d).map((x) => [x.name, tileLine(x).line]);

/**
 * "Make tea" (plain); "Weekly shop", whose first step is a call to "Plan meals", whose first step is broken down; "Get
 * better at hands" with an In any order block of three parts (one broken down); "Apply to Acme" resting on a wait.
 */
function base(): Data {
  return world(
    seq('T', 'Make tea', [step('t1', 'Boil the water'), step('t2', 'Pour')]),
    seq('S', 'Weekly shop', [{ id: 's-call', ref: 'M' }, step('s2', 'Go to the market')]),
    seq('M', 'Plan meals', [{ id: 'm-bd', ref: 'MB' }, step('m2', 'Write the list')]),
    seq('MB', 'Look in the fridge', [step('mb1', 'Open the fridge'), step('mb2', 'Note what is left')], { named: false }),
    seq('H', 'Get better at hands', [step('h1', 'Warm up'), { id: 'h-any', ref: 'ANY' }, step('h3', 'Compare')]),
    seq('ANY', 'In any order', [{ id: 'gesture', ref: 'G' }, step('study', 'Study the wrist'), step('copy', 'Master copy')], { named: false, any: true }),
    seq('G', 'Gesture practice', [step('g1', 'Draw 10 hands'), step('g2', 'Draw 10 feet')], { named: false }),
    seq('A', 'Apply to Acme', [step('a1', 'Send the CV'), { id: 'a2', wait: 'a reply from Acme' }]),
    seq('E', 'Empty one', []),
  );
}

describe('↑ Queue on a routine: its depth-first leaf, a paused run at the end', () => {
  it('a routine not running: a run of it at the end of the queue, at its first step — paused, not running, not the run the app is on', () => {
    let d = base();
    let a: Id;
    ({ d, id: a } = started(d, 'A'));
    d = ok(d, { kind: 'resume', runId: a });
    const r = run(d, { kind: 'push', routineId: 'T' });
    expect(r.ok).toBe(true);
    d = r.data;
    expect(rows(d)).toEqual([
      ['Apply to Acme', 'at Send the CV'],
      ['Make tea', 'at Boil the water'],
    ]);
    const pushed = readRun(d, r.runId!)!;
    expect(pushed.status).toBeUndefined();
    expect(pushed.touchedAt).toBeUndefined();
    // Starting it is not running it: what was running still is.
    expect(currentRun(d)?.id).toBe(a);
    expect(readRun(d, a)!.status).toBe('running');
    expect(homeQueue(d).find((x) => x.runId === r.runId)).toMatchObject({ state: 'paused', current: false });
  });

  it('it goes to the leaf: into a call and a step broken down, with its path', () => {
    const r = run(base(), { kind: 'push', routineId: 'S' });
    expect(r.ok).toBe(true);
    const row = homeQueue(r.data)[0];
    expect(row).toMatchObject({ name: 'Weekly shop', at: 'Open the fridge', path: ['Weekly shop', 'Plan meals', 'Look in the fridge'] });
    // Resume lands exactly there.
    const d = ok(r.data, { kind: 'resume', runId: r.runId! });
    expect(readRun(d, r.runId!)!.frames.map((f) => f.at)).toEqual(['s-call', 'm-bd', 'mb1']);
  });

  it('behind the others, also after the queue was reordered', () => {
    let d = base();
    let a: Id;
    let h: Id;
    ({ d, id: a } = started(d, 'A'));
    ({ d, id: h } = started(d, 'H'));
    d = ok(d, { kind: 'queue', runId: h, to: 'top' });
    d = ok(d, { kind: 'push', routineId: 'T' });
    expect(homeQueue(d).map((x) => x.name)).toEqual(['Get better at hands', 'Apply to Acme', 'Make tea']);
    expect(a).toBeTruthy();
  });

  it('already queued: said (refused `queued`, naming its run) and not duplicated', () => {
    let d = base();
    const r = run(d, { kind: 'push', routineId: 'T' });
    d = r.data;
    const again = run(d, { kind: 'push', routineId: 'T' });
    expect(again).toMatchObject({ ok: false, reason: 'queued', runId: r.runId });
    expect(again.data).toBe(d);
    expect(homeQueue(d)).toHaveLength(1);
  });

  it('a routine with no steps has nothing to queue; a removed one is gone; a task is not a routine to push', () => {
    const d = base();
    expect(run(d, { kind: 'push', routineId: 'E' })).toMatchObject({ ok: false, reason: 'empty' });
    expect(run(d, { kind: 'push', routineId: 'MB' })).toMatchObject({ ok: false, reason: 'gone' });
  });

  it('said with its Undo label: "Added “Make tea” to Up next"', () => {
    expect(whatChanged(base(), { kind: 'push', routineId: 'T' })).toBe('Added “Make tea” to Up next');
  });
});

describe('↑ Queue on an In any order part: a row of its own', () => {
  /** Get better at hands, in its block, inside "Gesture practice" at "Draw 10 hands". */
  function inBlock() {
    let d = base();
    let h: Id;
    ({ d, id: h } = started(d, 'H'));
    d = ok(d, { kind: 'resume', runId: h });
    d = ok(d, { kind: 'next', runId: h });
    d = ok(d, { kind: 'part', runId: h, level: 0, part: 'gesture' });
    d = ok(d, { kind: 'pause', runId: h });
    return { d, h };
  }

  it('the part gets its own row at the end, at its leaf, with its path; the run keeps its own row', () => {
    let { d, h } = inBlock();
    d = ok(d, { kind: 'push', routineId: 'T' });
    d = ok(d, { kind: 'pushPart', runId: h, level: 0, part: 'study' });
    expect(homeQueue(d).map((x) => [x.name, tileLine(x).line, x.path, x.queuedPart ?? null])).toEqual([
      ['Get better at hands', 'Gesture practice · at Draw 10 hands', ['Get better at hands', 'In any order', 'Gesture practice'], null],
      ['Make tea', 'at Boil the water', ['Make tea'], null],
      ['Get better at hands', 'Study the wrist · at Study the wrist', ['Get better at hands', 'In any order'], 'study'],
    ]);
    // Stored on the run, the place untouched.
    expect(d.runs[h].queued).toEqual([{ part: 'study', queue: expect.any(Number) }]);
  });

  it('a part not started that is broken down queues its first step; one put down, where it was put down', () => {
    let { d, h } = inBlock();
    d = ok(d, { kind: 'resume', runId: h });
    d = ok(d, { kind: 'next', runId: h });
    d = ok(d, { kind: 'part', runId: h, level: 0, part: 'copy' });
    d = ok(d, { kind: 'pause', runId: h });
    d = ok(d, { kind: 'pushPart', runId: h, level: 0, part: 'gesture' });
    expect(homeQueue(d)[1]).toMatchObject({ queuedPart: 'gesture', at: 'Draw 10 feet', path: ['Get better at hands', 'In any order', 'Gesture practice'] });
  });

  it('the part the run is in, or one already queued, is said and not duplicated; a finished one cannot be queued', () => {
    let { d, h } = inBlock();
    expect(run(d, { kind: 'pushPart', runId: h, level: 0, part: 'gesture' })).toMatchObject({ ok: false, reason: 'queued' });
    d = ok(d, { kind: 'pushPart', runId: h, level: 0, part: 'study' });
    expect(run(d, { kind: 'pushPart', runId: h, level: 0, part: 'study' })).toMatchObject({ ok: false, reason: 'queued' });
    expect(homeQueue(d)).toHaveLength(2);
    // Gesture finished: Next past its last step.
    d = ok(d, { kind: 'resume', runId: h });
    d = ok(d, { kind: 'next', runId: h });
    d = ok(d, { kind: 'next', runId: h });
    expect(run(d, { kind: 'pushPart', runId: h, level: 0, part: 'gesture' })).toMatchObject({ ok: false, reason: 'ended' });
  });

  it('Resume on the part’s row takes it up there: its row goes (the run’s row carries it now)', () => {
    let { d, h } = inBlock();
    d = ok(d, { kind: 'pushPart', runId: h, level: 0, part: 'study' });
    d = ok(d, { kind: 'part', runId: h, level: 0, part: 'study' });
    d = ok(d, { kind: 'resume', runId: h });
    expect(homeQueue(d).map((x) => [tileLine(x).line, x.queuedPart ?? null])).toEqual([['Study the wrist · at Study the wrist', null]]);
    expect(d.runs[h].queued).toBeUndefined();
  });

  it('taking a part’s row off never stops its run: the run, its place and the part stay exactly as they were', () => {
    let { d, h } = inBlock();
    d = ok(d, { kind: 'pushPart', runId: h, level: 0, part: 'study' });
    const before = JSON.parse(JSON.stringify(d.runs[h]));
    d = ok(d, { kind: 'unqueue', runId: h, part: 'study' });
    const { queued: _q, ...was } = before;
    expect(d.runs[h]).toEqual(was);
    expect(homeQueue(d).map((x) => x.queuedPart ?? null)).toEqual([null]);
    expect(partsTree(d, h)[0].parts.find((p) => p.item === 'study')).toMatchObject({ state: 'new' });
    expect(whatChanged(d, { kind: 'pushPart', runId: h, level: 0, part: 'study' })).toBe('Added “Study the wrist” to Up next');
  });

  it('a part’s row moves like any row: the rows are renumbered together, in one write', () => {
    let { d, h } = inBlock();
    d = ok(d, { kind: 'push', routineId: 'T' });
    d = ok(d, { kind: 'pushPart', runId: h, level: 0, part: 'study' });
    d = ok(d, { kind: 'queue', runId: h, part: 'study', to: 'top' });
    expect(homeQueue(d).map((x) => [x.name, x.queuedPart ?? null])).toEqual([
      ['Get better at hands', 'study'],
      ['Get better at hands', null],
      ['Make tea', null],
    ]);
    expect(d.runs[h]).toMatchObject({ queue: 2, queued: [{ part: 'study', queue: 1 }] });
  });

  it('a `queued` in a shape this version cannot read is kept as it is: no part row, nothing queued over it', () => {
    let { d, h } = inBlock();
    d = { ...d, runs: { ...d.runs, [h]: { ...d.runs[h], queued: { later: true } } } };
    expect(homeQueue(d)).toHaveLength(1);
    expect(run(d, { kind: 'pushPart', runId: h, level: 0, part: 'study' })).toMatchObject({ ok: false, reason: 'cannot' });
    d = ok(d, { kind: 'resume', runId: h });
    d = ok(d, { kind: 'next', runId: h });
    expect(d.runs[h].queued).toEqual({ later: true });
  });
});

describe('one-off tasks', () => {
  it('a task is the typed words at the end of the queue, belonging to no routine — never on My routines', () => {
    let d = base();
    d = ok(d, { kind: 'push', routineId: 'T' });
    const r = run(d, { kind: 'task', words: '  Buy milk ' });
    expect(r.ok).toBe(true);
    d = r.data;
    expect(homeQueue(d).map((x) => [x.name, x.task ?? false])).toEqual([
      ['Make tea', false],
      ['Buy milk', true],
    ]);
    // Stored as the smallest thing an older build reads: an unnamed routine of one step, and a run of it.
    expect(d.routines[r.routineId!]).toMatchObject({ words: 'Buy milk', named: false, task: true, items: [{ text: 'Buy milk' }] });
    expect(readRun(d, r.runId!)).toMatchObject({ routineId: r.routineId, frames: [{ seq: r.routineId, round: 1 }] });
    expect(readRun(d, r.runId!)!.status).toBeUndefined();
    expect(myRoutines(d).map((r) => r.name)).not.toContain('Buy milk');
    expect(readRoutine(d, r.routineId!)!.task).toBe(true);
    expect(run(d, { kind: 'task', words: '   ' })).toMatchObject({ ok: false, reason: 'empty' });
  });

  it('Done takes it off (its run ends — no "Done with", which is final: this one has an Undo); Remove takes the task out', () => {
    let d = base();
    const r = run(d, { kind: 'task', words: 'Buy milk' });
    d = r.data;
    const off = run(d, { kind: 'taskOff', runId: r.runId!, how: 'done' });
    expect(off.ok).toBe(true);
    expect(off.said).toBeUndefined();
    expect(homeQueue(off.data)).toEqual([]);
    expect(off.data.runs[r.runId!]).toMatchObject({ endedAt: expect.any(String), endedBy: 'done' });
    expect(whatChanged(d, { kind: 'taskOff', runId: r.runId!, how: 'done' })).toBe('Done: “Buy milk”');
    const gone = ok(d, { kind: 'taskOff', runId: r.runId!, how: 'remove' });
    expect(gone.routines[r.routineId!].removedAt).toEqual(expect.any(String));
    expect(homeQueue(gone)).toEqual([]);
    // Only a task is taken off so: a routine's run is not.
    const tea = run(d, { kind: 'push', routineId: 'T' });
    expect(run(tea.data, { kind: 'taskOff', runId: tea.runId!, how: 'done' })).toMatchObject({ ok: false, reason: 'gone' });
  });

  it('Edit words changes its words and its step, in one write', () => {
    let d = base();
    const r = run(d, { kind: 'task', words: 'Buy milk' });
    d = ok(r.data, { kind: 'taskWords', runId: r.runId!, words: 'Buy oat milk' });
    expect(homeQueue(d)[0]).toMatchObject({ name: 'Buy oat milk', at: 'Buy oat milk' });
    expect(d.routines[r.routineId!]).toMatchObject({ words: 'Buy oat milk', items: [{ text: 'Buy oat milk' }] });
    expect(run(d, { kind: 'taskWords', runId: r.runId!, words: ' ' })).toMatchObject({ ok: false, reason: 'empty' });
  });

  it('a task moves like any row', () => {
    let d = base();
    d = ok(d, { kind: 'push', routineId: 'T' });
    const r = run(d, { kind: 'task', words: 'Buy milk' });
    d = ok(r.data, { kind: 'queue', runId: r.runId!, to: 'top' });
    expect(homeQueue(d).map((x) => x.name)).toEqual(['Buy milk', 'Make tea']);
    d = ok(d, { kind: 'queue', runId: r.runId!, to: 1 });
    expect(homeQueue(d).map((x) => x.name)).toEqual(['Make tea', 'Buy milk']);
  });
});

describe('"Up next": the next row', () => {
  it('the first row that is not waiting is next — a run waiting is never the next row, and shows what it waits for', () => {
    let d = base();
    let a: Id;
    ({ d, id: a } = started(d, 'A'));
    d = ok(d, { kind: 'resume', runId: a });
    d = ok(d, { kind: 'next', runId: a });
    d = ok(d, { kind: 'pause', runId: a });
    d = ok(d, { kind: 'push', routineId: 'T' });
    const q = homeQueue(d);
    expect(q.map((x) => [x.name, x.next ?? false, x.state])).toEqual([
      ['Apply to Acme', false, 'waiting'],
      ['Make tea', true, 'paused'],
    ]);
    expect(tileLine(q[0]).line).toMatch(/^waiting for a reply from Acme/);
  });

  it('the top row is next when it is not waiting; with every row waiting none is', () => {
    let d = base();
    d = ok(d, { kind: 'push', routineId: 'T' });
    d = ok(d, { kind: 'task', words: 'Buy milk' });
    expect(homeQueue(d).map((x) => x.next ?? false)).toEqual([true, false]);
    let a: Id;
    let d2 = base();
    ({ d: d2, id: a } = started(d2, 'A'));
    d2 = ok(d2, { kind: 'resume', runId: a });
    d2 = ok(d2, { kind: 'next', runId: a });
    expect(homeQueue(d2).map((x) => x.next ?? false)).toEqual([false]);
  });

  it('old data (no task, no part pushed) reads exactly as P-100 ordered it', () => {
    let d = base();
    let a: Id;
    let tea: Id;
    ({ d, id: a } = started(d, 'A'));
    ({ d, id: tea } = started(d, 'T'));
    expect(queueRows(d).map((r) => r.run.id)).toEqual([a, tea]);
    expect(Object.values(d.runs).every((r) => !('queued' in r) && !('queue' in r))).toBe(true);
  });
});
