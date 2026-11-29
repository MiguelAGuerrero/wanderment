/**
 * P-118: steps taken to another level, wrapped in a block, a block taken apart, steps copied or removed together.
 * Expected values are the request's: "handle groups of steps within a routine via selection and quickly nest them within
 * our broader structures, such as for-eaches or in any order", "drag top-level steps to be substeps of another step".
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { editRoutine, Env, Item, readRoutine, readRun, Result, RoutineEdit, runVerb } from './run';
import { planView, whatChanged } from './runView';
import { Data, emptyData, Id, Routine } from './types';

let n = 0;
beforeEach(() => {
  n = 0;
});
const env = (): Env => ({ now: '2026-11-28T10:00:00.000Z', id: () => `n${++n}` });
const edit = (d: Data, routineId: Id, e: RoutineEdit): Result => editRoutine(d, routineId, e, env());
const ok = (d: Data, routineId: Id, e: RoutineEdit): Data => {
  const r = edit(d, routineId, e);
  expect(r.ok, `${JSON.stringify(e)} refused: ${r.reason}`).toBe(true);
  return r.data;
};
const step = (id: string, extra: Record<string, unknown> = {}): Item => ({ id, text: id, ...extra }) as Item;
const wait = (id: string): Item => ({ id, wait: id });
const ref = (id: string, to: string): Item => ({ id, ref: to });
const seq = (id: string, items: Item[], extra: Record<string, unknown> = {}): Routine => ({ id, words: id, named: true, createdAt: '2026-11-01T00:00:00.000Z', items, ...extra });
const inner = (id: string, items: Item[], extra: Record<string, unknown> = {}): Routine => seq(id, items, { named: false, ...extra });
const world = (...ss: Routine[]): Data => ({ ...emptyData(), routines: Object.fromEntries(ss.map((s) => [s.id, s])) });
const ids = (d: Data, id: Id) => readRoutine(d, id)!.items.map((i) => i.id);
/** Top: a, B (a step broken down: b1, b2), c, E (a for each over {xs}: e1), A (an In any order block: p1), d. */
const base = (): Data =>
  world(
    seq('r', [step('a'), ref('B', 'bb'), step('c'), ref('E', 'ee'), ref('A', 'aa'), step('d')]),
    inner('bb', [step('b1'), step('b2')]),
    inner('ee', [step('e1')], { each: { item: 'x', list: 'xs' }, words: 'For each x in {xs}' }),
    inner('aa', [step('p1')], { any: true, words: 'In any order' }),
  );

describe('P-118: taking steps to another level', () => {
  it('a top-level step dragged into a step broken down is its last smaller step, and leaves the routine', () => {
    const d = ok(base(), 'r', { kind: 'nest', items: ['a'], under: 'B' });
    expect(ids(d, 'r')).toEqual(['B', 'c', 'E', 'A', 'd']);
    expect(ids(d, 'bb')).toEqual(['b1', 'b2', 'a']);
  });
  it('several steps go together, in the order they stood, into a for each or an In any order block', () => {
    let d = ok(base(), 'r', { kind: 'nest', items: ['d', 'c'], under: 'E' });
    expect(ids(d, 'ee')).toEqual(['e1', 'c', 'd']);
    d = ok(d, 'r', { kind: 'nest', items: ['a'], under: 'A' });
    expect(ids(d, 'aa')).toEqual(['p1', 'a']);
    expect(ids(d, 'r')).toEqual(['B', 'E', 'A']);
  });
  it('dropped on a plain step, that step becomes a step broken down (same id, its words the heading) holding them', () => {
    const d = ok(base(), 'r', { kind: 'nest', items: ['a', 'd'], under: 'c' });
    expect(ids(d, 'r')).toEqual(['B', 'c', 'E', 'A']);
    const row = readRoutine(d, 'r')!.items.find((i) => i.id === 'c') as { ref: string };
    expect(readRoutine(d, row.ref)).toMatchObject({ words: 'c', named: false });
    expect(ids(d, row.ref)).toEqual(['a', 'd']);
    // In Plan it is one row with its smaller steps under it.
    expect(planView(d, { routineId: 'r' })!.rows.filter((r) => r.path[0] === 'c').map((r) => r.itemId)).toEqual(['c', 'a', 'd']);
  });
  it('a step that gives a name, a wait and a routine are not dropped on (nothing to hold them)', () => {
    const d = world(seq('r', [step('a'), step('g', { out: 'x' }), wait('w'), ref('k', 'other')]), seq('other', [step('o')]));
    for (const under of ['g', 'w', 'k']) expect(edit(d, 'r', { kind: 'nest', items: ['a'], under }).reason).toBe('cannot');
  });
  it('an In any order block takes only steps and steps broken down as parts', () => {
    const d = world(seq('r', [wait('w'), ref('E', 'ee'), step('s'), ref('B', 'bb'), ref('A', 'aa')]), inner('bb', [step('b1')]), inner('ee', [step('e1')], { each: { item: 'x', list: 'xs' } }), inner('aa', [], { any: true }));
    expect(edit(d, 'r', { kind: 'nest', items: ['w'], under: 'A' }).reason).toBe('cannot');
    expect(edit(d, 'r', { kind: 'nest', items: ['E'], under: 'A' }).reason).toBe('cannot');
    expect(ids(ok(d, 'r', { kind: 'nest', items: ['s', 'B'], under: 'A' }), 'aa')).toEqual(['s', 'B']);
  });
  it('a block is never put inside itself or what it holds; another routine’s steps are out of reach', () => {
    const d = base();
    expect(edit(d, 'r', { kind: 'nest', items: ['B'], under: 'B' }).reason).toBe('cannot');
    const deep = ok(d, 'r', { kind: 'nest', items: ['c'], under: 'B' });
    expect(edit(deep, 'r', { kind: 'moveTo', items: ['B'], into: 'bb' }).reason).toBe('cannot');
    const two = world(seq('r', [step('a')]), seq('q', [step('z')]));
    expect(edit(two, 'r', { kind: 'moveTo', items: ['a'], into: 'q' }).reason).toBe('cannot');
  });
  it('moveTo puts steps at a place: first, after a step, or the end — in the same sequence or in a block, and out of one', () => {
    let d = ok(base(), 'r', { kind: 'moveTo', items: ['d', 'c'], after: null });
    expect(ids(d, 'r')).toEqual(['c', 'd', 'a', 'B', 'E', 'A']);
    d = ok(d, 'r', { kind: 'moveTo', items: ['a'], into: 'bb', after: 'b1' });
    expect(ids(d, 'bb')).toEqual(['b1', 'a', 'b2']);
    // Out of the block, after the block's row.
    d = ok(d, 'bb', { kind: 'moveTo', items: ['b2', 'a'], into: 'r', after: 'B' });
    expect(ids(d, 'r')).toEqual(['c', 'd', 'B', 'a', 'b2', 'E', 'A']);
    expect(ids(d, 'bb')).toEqual(['b1']);
    expect(edit(d, 'r', { kind: 'moveTo', items: ['c'], after: 'c' }).reason).toBe('no-such-step');
    expect(edit(d, 'r', { kind: 'moveTo', items: ['nope'] }).reason).toBe('no-such-step');
    expect(edit(d, 'r', { kind: 'moveTo', items: [] }).reason).toBe('empty');
  });
  it('a move that changes nothing is the same data', () => {
    const d = base();
    const r = edit(d, 'r', { kind: 'moveTo', items: ['d'] });
    expect(r.ok && r.data === d).toBe(true);
  });
  it('Repeat from here keeps standing before the step it stood before', () => {
    const d0 = world(seq('r', [step('a'), step('b'), step('c'), step('d')], { repeatFrom: 2 }), inner('x', []));
    // Two steps from above it into a block: it now stands before c, which is second.
    const raw = world(seq('r', [step('a'), step('b'), step('c'), ref('X', 'x'), step('d')], { repeatFrom: 2 }), inner('x', []));
    const d = ok(raw, 'r', { kind: 'nest', items: ['a', 'b'], under: 'X' });
    expect(ids(d, 'r')).toEqual(['c', 'X', 'd']);
    expect((d.routines.r as Routine).repeatFrom).toBe(0);
    // Out the other way, from under it to above it.
    const e = ok(d0, 'r', { kind: 'moveTo', items: ['d'], after: 'a' });
    expect(ids(e, 'r')).toEqual(['a', 'd', 'b', 'c']);
    expect((e.routines.r as Routine).repeatFrom).toBe(3);
  });
});

describe('P-118: grouping selected steps', () => {
  it('as a step broken down: a new row at the first one’s place, its heading the words given, the others gathered in order', () => {
    const d = ok(base(), 'r', { kind: 'group', items: ['d', 'a', 'c'], as: { step: '  Morning   stuff ' } });
    expect(ids(d, 'r')).toEqual(['n2', 'B', 'E', 'A']);
    const row = readRoutine(d, 'r')!.items[0] as { ref: string };
    expect(readRoutine(d, row.ref)).toMatchObject({ words: 'Morning stuff', named: false });
    expect(ids(d, row.ref)).toEqual(['a', 'c', 'd']);
    expect(edit(base(), 'r', { kind: 'group', items: ['a'], as: { step: '  ' } }).reason).toBe('empty');
  });
  it('as a for each, as Add’s: its item and list, no list of its own', () => {
    const d = ok(base(), 'r', { kind: 'group', items: ['a', 'c'], as: { each: { item: 'photo', list: 'photos' } } });
    const row = readRoutine(d, 'r')!.items[0] as { ref: string };
    expect(readRoutine(d, row.ref)).toMatchObject({ each: { item: 'photo', list: 'photos' }, words: 'For each photo in {photos}' });
    expect(ids(d, row.ref)).toEqual(['a', 'c']);
    expect(edit(base(), 'r', { kind: 'group', items: ['a'], as: { each: { item: 'x', list: 'x' } } }).reason).toBe('cannot');
  });
  it('as In any order: only steps and steps broken down', () => {
    const d = ok(base(), 'r', { kind: 'group', items: ['a', 'B', 'c'], as: { any: true } });
    const row = readRoutine(d, 'r')!.items[0] as { ref: string };
    expect(readRoutine(d, row.ref)).toMatchObject({ any: true, words: 'In any order' });
    expect(ids(d, row.ref)).toEqual(['a', 'B', 'c']);
    expect(edit(base(), 'r', { kind: 'group', items: ['a', 'E'], as: { any: true } }).reason).toBe('cannot');
    const w = world(seq('r', [step('a'), wait('w')]));
    expect(edit(w, 'r', { kind: 'group', items: ['a', 'w'], as: { any: true } }).reason).toBe('cannot');
    // A wait can be grouped as a step broken down.
    expect(ok(w, 'r', { kind: 'group', items: ['a', 'w'], as: { step: 'Both' } })).toBeTruthy();
  });
  it('steps on both sides of Repeat from here are not grouped; on one side, the divider keeps its place among the rest', () => {
    const d = world(seq('r', [step('a'), step('b'), step('c'), step('d')], { repeatFrom: 2 }));
    expect(edit(d, 'r', { kind: 'group', items: ['b', 'c'], as: { step: 'x' } }).reason).toBe('cannot');
    const above = ok(d, 'r', { kind: 'group', items: ['a', 'b'], as: { step: 'x' } });
    expect(ids(above, 'r')).toEqual(['n2', 'c', 'd']);
    expect((above.routines.r as Routine).repeatFrom).toBe(1);
    const below = ok(d, 'r', { kind: 'group', items: ['c', 'd'], as: { step: 'x' } });
    expect(ids(below, 'r').slice(0, 2)).toEqual(['a', 'b']);
    expect(ids(below, 'r')).toHaveLength(3);
    expect((below.routines.r as Routine).repeatFrom).toBe(2);
  });
  it('inside an In any order block a group is a part: a step broken down of steps', () => {
    const d = world(seq('r', [ref('A', 'aa')]), inner('aa', [step('p1'), step('p2'), step('p3')], { any: true }));
    const g = ok(d, 'aa', { kind: 'group', items: ['p1', 'p2'], as: { step: 'Pair' } });
    expect(ids(g, 'aa')).toEqual(['n2', 'p3']);
    expect(edit(d, 'aa', { kind: 'group', items: ['p1'], as: { any: true } }).reason).toBe('cannot');
  });
});

describe('P-118: taking a block apart, copying, removing together', () => {
  it('ungroup puts the block’s steps where its row was, in order', () => {
    const d = ok(base(), 'r', { kind: 'ungroup', item: 'B' });
    expect(ids(d, 'r')).toEqual(['a', 'b1', 'b2', 'c', 'E', 'A', 'd']);
    expect(edit(base(), 'r', { kind: 'ungroup', item: 'a' }).reason).toBe('not-a-routine');
    // A for each and an In any order block, too; out of an In any order block, steps stay parts.
    expect(ids(ok(base(), 'r', { kind: 'ungroup', item: 'E' }), 'r')).toContain('e1');
    expect(ids(ok(base(), 'r', { kind: 'ungroup', item: 'A' }), 'r')).toContain('p1');
  });
  it('ungroup keeps Repeat from here before the step it stood before, and refuses a block with its own', () => {
    const d = world(seq('r', [step('a'), ref('B', 'bb'), step('c')], { repeatFrom: 2 }), inner('bb', [step('b1'), step('b2')]));
    const u = ok(d, 'r', { kind: 'ungroup', item: 'B' });
    expect((u.routines.r as Routine).repeatFrom).toBe(3);
    const own = world(seq('r', [ref('B', 'bb')]), inner('bb', [step('b1'), step('b2')], { repeatFrom: 1 }));
    expect(edit(own, 'r', { kind: 'ungroup', item: 'B' }).reason).toBe('cannot');
  });
  it('an empty block is taken apart to nothing', () => {
    const d = world(seq('r', [step('a'), ref('E', 'ee')]), inner('ee', [], { each: { item: 'x', list: 'xs' } }));
    expect(ids(ok(d, 'r', { kind: 'ungroup', item: 'E' }), 'r')).toEqual(['a']);
  });
  it('duplicate puts copies with new ids right after the last one; a block gets a copy of its own smaller steps', () => {
    const d = ok(base(), 'r', { kind: 'duplicate', items: ['a', 'B'] });
    const top = readRoutine(d, 'r')!.items;
    expect(top.map((i) => i.id).slice(0, 2)).toEqual(['a', 'B']);
    const copy = top[2] as { id: string; text: string };
    expect(copy.text).toBe('a');
    expect(copy.id).not.toBe('a');
    const copied = top[3] as { id: string; ref: string };
    expect(copied.ref).not.toBe('bb');
    expect(readRoutine(d, copied.ref)!.items.map((i) => (i as { text: string }).text)).toEqual(['b1', 'b2']);
    // Changing one never changes the other.
    const r = ok(d, copied.ref, { kind: 'reword', item: readRoutine(d, copied.ref)!.items[0].id, text: 'changed' });
    expect((readRoutine(r, 'bb')!.items[0] as { text: string }).text).toBe('b1');
    expect(top.length).toBe(8);
  });
  it('a copy stays on the same side of Repeat from here as the steps it was made from', () => {
    const d = world(seq('r', [step('a'), step('b'), step('c')], { repeatFrom: 1 }));
    expect((ok(d, 'r', { kind: 'duplicate', items: ['a'] }).routines.r as Routine).repeatFrom).toBe(2);
    expect((ok(d, 'r', { kind: 'duplicate', items: ['b'] }).routines.r as Routine).repeatFrom).toBe(1);
  });
  it('removeMany is one edit; a step that is not there refuses it whole', () => {
    const d = ok(base(), 'r', { kind: 'removeMany', items: ['a', 'B', 'd'] });
    expect(ids(d, 'r')).toEqual(['c', 'E', 'A']);
    expect(edit(base(), 'r', { kind: 'removeMany', items: ['a', 'zzz'] }).reason).toBe('no-such-step');
  });
  it('each says what it did, in words', () => {
    const d = base();
    const said = (e: RoutineEdit) => whatChanged(d, { kind: 'editRoutine', routineId: 'r', edit: e });
    expect(said({ kind: 'moveTo', items: ['a'], into: 'bb' })).toBe('Moved “a” into “bb”');
    expect(said({ kind: 'nest', items: ['a', 'c'], under: 'B' })).toBe('Moved 2 steps under “B”'.replace('“B”', '“bb”'));
    expect(said({ kind: 'group', items: ['a', 'c'], as: { step: 'Pair' } })).toBe('Grouped 2 steps as “Pair”');
    expect(said({ kind: 'ungroup', item: 'B' })).toBe('Took “bb” apart');
    expect(said({ kind: 'duplicate', items: ['a'] })).toBe('Copied “a”');
    expect(said({ kind: 'removeMany', items: ['a', 'c', 'd'] })).toBe('Removed 3 steps');
  });
});

describe('P-118: a run keeps standing', () => {
  it('a run on a step that is moved into a block stands on a step that is still where it was; the edit is never refused for it', () => {
    let d = base();
    const r = runVerb(d, { kind: 'start', routineId: 'r' }, env());
    expect(r.ok).toBe(true);
    d = r.data;
    const id = Object.keys(d.runs)[0];
    expect(readRun(d, id)!.frames[0].at).toBe('a');
    const moved = edit(d, 'r', { kind: 'nest', items: ['a'], under: 'B' });
    expect(moved.ok).toBe(true);
    // It stands on the next step that survives (never stranded, never ended).
    expect(readRun(moved.data, id)!.frames[0].at).toBe('B');
    expect(readRun(moved.data, id)!.endedAt).toBeUndefined();
  });
  it('a run on a plain step that becomes a step broken down is put on one of its smaller steps, not on a row it cannot rest on', () => {
    let d = base();
    d = runVerb(d, { kind: 'start', routineId: 'r' }, env()).data;
    const id = Object.keys(d.runs)[0];
    d = runVerb(d, { kind: 'next', runId: id }, env()).data;
    d = runVerb(d, { kind: 'next', runId: id }, env()).data;
    expect(readRun(d, id)!.frames.at(-1)!.at).toBe('c');
    const moved = edit(d, 'r', { kind: 'nest', items: ['d'], under: 'c' });
    expect(moved.ok).toBe(true);
    const run = readRun(moved.data, id)!;
    expect(run.endedAt).toBeUndefined();
    expect(planView(moved.data, { runId: id })).toBeTruthy();
  });
});
