/**
 * B-20 slice 1: an ended run keeps a record apart from its routine. Expected values come from the brief
 * (docs/product/briefs/B-20-executions-and-outcomes.md, Slice 1 "Done when") and DESIGN.md "Looking back", not from
 * running the engine: editing a routine afterwards leaves the record; a run that called another records both; a run
 * with no record reads as before; a record in a later shape is kept and never written over; the size is capped.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { editRoutine, Env, Item, readRun, Result, RoutineEdit, runVerb, Verb } from './run';
import { RECORD_LIMITS, readRecord, withNote, withSnapshot, withValue } from './record';
import { Data, emptyData, Id, Routine } from './types';

const T0 = Date.UTC(2026, 10, 29, 9, 0, 0);
let n = 0;
let t = 0;
beforeEach(() => {
  n = 0;
  t = 0;
});
const env = (): Env => ({ now: new Date(T0 + 1000 * t++).toISOString(), id: () => `x${++n}` });
const go = (d: Data, verb: Verb): Result => runVerb(d, verb, env());
const ok = (d: Data, verb: Verb): Data => {
  const r = go(d, verb);
  expect(r.ok, `${JSON.stringify(verb)} refused: ${r.reason}`).toBe(true);
  return r.data;
};
const okEdit = (d: Data, routineId: Id, e: RoutineEdit): Data => {
  const r = editRoutine(d, routineId, e, env());
  expect(r.ok, `${JSON.stringify(e)} refused: ${r.reason}`).toBe(true);
  return r.data;
};
const step = (id: string, text = id): Item => {
  const m = /^(.*?)\s*>(\S.*)$/.exec(text);
  return m ? ({ id, text: m[1], out: m[2] } as Item) : { id, text };
};
const ref = (id: string, to: string): Item => ({ id, ref: to }) as Item;
const seq = (id: string, words: string, items: Item[], extra: Record<string, unknown> = {}): Routine => ({ id, words, named: true, createdAt: '2026-11-01T00:00:00.000Z', items, ...extra });
const block = (id: string, item: string, list: string, items: Item[]): Routine => seq(id, `For each ${item} in {${list}}`, items, { named: false, each: { item, list } });
const world = (...ss: Routine[]): Data => ({ ...emptyData(), routines: Object.fromEntries(ss.map((s) => [s.id, s])) });
const json = (v: unknown) => JSON.parse(JSON.stringify(v));
const begin = (d: Data, routineId: Id) => {
  const r = go(d, { kind: 'start', routineId });
  expect(r.ok).toBe(true);
  return { d: r.data, id: r.runId! };
};
const value = (d: Data, runId: Id, name: string, text: string, items?: string[]) => {
  const at = readRun(d, runId)!;
  const frame = at.frames[at.frames.length - 1];
  return ok(d, { kind: 'value', runId, name, text, item: frame.at!, ...(items && { items }) });
};
const next = (d: Data, runId: Id, times = 1) => {
  for (let i = 0; i < times; i++) d = ok(d, { kind: 'next', runId });
  return d;
};
/** Ended where it stands: paused, then End this run. */
const stop = (d: Data, runId: Id) => ok(ok(d, { kind: 'pause', runId }), { kind: 'done', runId, whole: true });
const record = (d: Data, id: Id) => readRecord(d.runs[id]);
const ids = (d: Data, id: Id) => record(d, id)!.routines.map((r) => r.id);

/** Draw: find the photos, a for each over them (draw one, name the drawing), then rank. */
const drawing = () =>
  world(
    seq('D', 'Drawing practice', [step('find', 'Find reference photos >photos'), ref('row', 'E'), step('rank', 'Rank the drawings')]),
    block('E', 'photo', 'photos', [step('draw', 'Draw {photo}'), step('name', 'Name the drawing >drawing')]),
  );
/** Gone through to its end: two photos, a drawing named in each round. */
const drawn = () => {
  const s = begin(drawing(), 'D');
  let d = value(s.d, s.id, 'photos', 'a\nb', ['a', 'b']);
  d = next(d, s.id, 2);
  d = value(d, s.id, 'drawing', 'first');
  d = next(d, s.id, 2);
  d = value(d, s.id, 'drawing', 'second');
  d = next(d, s.id, 2);
  return { d, id: s.id };
};

describe('a run that ends keeps a record apart from its routine', () => {
  it('editing the routine afterwards leaves the record as it was', () => {
    const { d, id } = drawn();
    expect(readRun(d, id)!.endedAt).toBeDefined();
    const before = json(d.runs[id].record);
    expect(record(d, id)!.routines.find((r) => r.id === 'D')!.items).toHaveLength(3);
    let e = okEdit(d, 'D', { kind: 'reword', item: 'rank', text: 'Pick the best' });
    e = okEdit(e, 'D', { kind: 'remove', item: 'find' });
    e = okEdit(e, 'D', { kind: 'addStep', text: 'Show someone' });
    e = okEdit(e, 'D', { kind: 'rename', words: 'Sketching' });
    e = okEdit(e, 'E', { kind: 'reword', item: 'draw', text: 'Sketch {photo}' });
    e = okEdit(e, 'D', { kind: 'removeRoutine' });
    expect(e.routines.D.words).toBe('Sketching');
    expect(json(e.runs[id].record)).toEqual(before);
    expect(JSON.stringify(record(e, id)!.routines)).toContain('Rank the drawings');
    expect(JSON.stringify(record(e, id)!.routines)).not.toContain('Pick the best');
  });

  it('a run that called another routine records both, the routine as stored when it ended, root first', () => {
    const d0 = world(seq('P', 'Plan the trip', [ref('c', 'L'), step('after')]), seq('L', 'Look up fares', [step('a', 'Open the site'), step('b')]));
    const s = begin(d0, 'P');
    let d = ok(s.d, { kind: 'stepIn', runId: s.id });
    d = okEdit(d, 'L', { kind: 'reword', item: 'a', text: 'Open the app' });
    d = next(d, s.id, 3);
    expect(readRun(d, s.id)!.endedAt).toBeDefined();
    expect(ids(d, s.id)).toEqual(['P', 'L']);
    expect(JSON.stringify(record(d, s.id)!.routines[1])).toContain('Open the app');
  });

  it('the routines of a for each block are recorded, once each; a routine that calls itself ends it', () => {
    const { d, id } = drawn();
    expect(ids(d, id)).toEqual(['D', 'E']);
    const loop = world(seq('R', 'Again', [step('a'), ref('self', 'R')]));
    const s = begin(loop, 'R');
    const e = stop(next(s.d, s.id), s.id);
    expect(ids(e, s.id)).toEqual(['R']);
  });

  it('a draft is not part of the record', () => {
    const s = begin(world(seq('A', 'A', [step('a')], { draft: { items: [step('z')] } })), 'A');
    const d = next(s.d, s.id);
    expect(JSON.stringify(record(d, s.id)!.routines)).not.toContain('draft');
  });
});

describe('values', () => {
  it('keeps every value given with where, including the ones a for each round cleared', () => {
    const { d, id } = drawn();
    expect(readRun(d, id)!.values.filter((v) => v.name === 'drawing').map((v) => v.items.join(','))).not.toEqual(['first', 'second']);
    const rec = record(d, id)!.values.filter((v) => v.name === 'drawing');
    expect(rec.map((v) => v.items.join())).toEqual(['first', 'second']);
    expect(rec.map((v) => v.trail.at(-1)!.each)).toEqual([0, 1]);
    expect(rec[0].trail.map((f) => f.seq)).toEqual(['D', 'E']);
    expect(rec[0].item).toBe('name');
    const photos = record(d, id)!.values.find((v) => v.name === 'photos')!;
    expect(photos.items).toEqual(['a', 'b']);
    expect(photos.trail.map((f) => f.seq)).toEqual(['D']);
  });

  it('typing over a standing value replaces its entry; blanking by hand removes it; giving it again adds one', () => {
    const s = begin(world(seq('A', 'A', [step('a', 'Pick one >pick'), step('b')])), 'A');
    let d = value(s.d, s.id, 'pick', 'r');
    d = value(d, s.id, 'pick', 'red');
    expect(record(d, s.id)!.values.map((v) => v.items.join())).toEqual(['red']);
    d = value(d, s.id, 'pick', '');
    expect(record(d, s.id)!.values).toEqual([]);
    d = value(d, s.id, 'pick', 'blue');
    expect(record(d, s.id)!.values.map((v) => v.items.join())).toEqual(['blue']);
  });

  it('Start over, which takes a value away, keeps its entry', () => {
    const s = begin(world(seq('A', 'A', [step('a', 'Pick one >pick'), step('b', 'Use {pick}'), step('c')])), 'A');
    let d = value(s.d, s.id, 'pick', 'red');
    d = next(d, s.id);
    d = ok(d, { kind: 'restart', runId: s.id, level: 0 });
    expect(readRun(d, s.id)!.values).toEqual([]);

    expect(record(d, s.id)!.values.map((v) => v.items.join())).toEqual(['red']);
  });

  it('what Next is given for a row that owes it is logged', () => {
    const d0 = world(seq('P', 'P', [ref('c', 'L'), step('z')]), seq('L', 'L', [step('a', 'Find >found')]));
    const s = begin(d0, 'P');
    const d = ok(s.d, { kind: 'next', runId: s.id, owed: [{ name: 'found', text: 'a thing' }] });
    expect(record(d, s.id)!.values.map((v) => `${v.name}=${v.items.join()}`)).toEqual(['found=a thing']);
  });

  it('a value handed back by a call is not logged a second time', () => {
    const d0 = world(seq('P', 'P', [ref('c', 'L'), step('z', 'Use {found}')]), seq('L', 'L', [step('a', 'Find >found')]));
    const s = begin(d0, 'P');
    let d = ok(s.d, { kind: 'stepIn', runId: s.id });
    d = value(d, s.id, 'found', 'a thing');
    d = next(d, s.id, 2);
    expect(readRun(d, s.id)!.values.some((v) => v.name === 'found' && v.level === 0)).toBe(true);
    expect(record(d, s.id)!.values.filter((v) => v.name === 'found')).toHaveLength(1);
  });
});

describe('pause notes', () => {
  const open = () => begin(world(seq('A', 'A', [step('a'), step('b'), step('c')])), 'A');
  it('a note is logged, edited in place, taken out when blanked, and a later one is a second note', () => {
    const s = open();
    let d = ok(s.d, { kind: 'pause', runId: s.id, reason: 'the door' });
    expect(record(d, s.id)!.notes.map((x) => x.text)).toEqual(['the door']);
    d = ok(d, { kind: 'reason', runId: s.id, text: 'the doorbell' });
    expect(record(d, s.id)!.notes.map((x) => x.text)).toEqual(['the doorbell']);
    d = ok(d, { kind: 'reason', runId: s.id, text: '  ' });
    expect(record(d, s.id)!.notes).toEqual([]);
    d = ok(d, { kind: 'reason', runId: s.id, text: 'back' });
    d = ok(d, { kind: 'resume', runId: s.id });
    d = next(d, s.id);
    d = ok(d, { kind: 'pause', runId: s.id, reason: 'lunch' });
    expect(record(d, s.id)!.notes.map((x) => x.text)).toEqual(['back', 'lunch']);
  });

  it('"End this run" keeps the note, once; a run ended by Next after the place moved keeps it too', () => {
    const s = open();
    let d = ok(s.d, { kind: 'pause', runId: s.id, reason: 'later' });
    d = ok(d, { kind: 'done', runId: s.id, whole: true });
    expect(record(d, s.id)!.notes.map((x) => x.text)).toEqual(['later']);
    const t2 = open();
    let e = ok(t2.d, { kind: 'pause', runId: t2.id, reason: 'one' });
    e = ok(e, { kind: 'resume', runId: t2.id });
    e = next(e, t2.id, 3);
    expect(readRun(e, t2.id)!.endedAt).toBeDefined();
    expect(record(e, t2.id)!.notes.map((x) => x.text)).toEqual(['one']);
  });
});

describe('a run with no record', () => {
  it('reads exactly as it did: no record, and nothing is added by reading it', () => {
    const s = begin(world(seq('A', 'A', [step('a'), step('b')])), 'A');
    const ended = { ...s.d, runs: { ...s.d.runs, [s.id]: { ...s.d.runs[s.id], endedAt: '2026-11-28T10:00:00.000Z', endedBy: 'done' } } };
    const before = json(ended);
    expect(readRecord(ended.runs[s.id])).toBeUndefined();
    expect(readRun(ended, s.id)).toMatchObject({ endedAt: '2026-11-28T10:00:00.000Z', endedBy: 'done' });
    expect('record' in ended.runs[s.id]).toBe(false);
    expect(json(ended)).toEqual(before);
  });

  it('a run open before this version ends with its routines and its note, and no value it never saw', () => {
    const s = begin(world(seq('A', 'A', [step('a', 'Pick >pick'), step('b')])), 'A');
    // As the build before B-20 left it: a value standing, a note, no record.
    const old = { ...s.d.runs[s.id], values: [{ name: 'pick', items: ['red'], level: 0, seq: 'A', item: 'a', at: '2026-11-28T10:00:00.000Z' }], reason: 'old note' };
    const d = next({ ...s.d, runs: { ...s.d.runs, [s.id]: old } }, s.id, 2);
    expect(readRun(d, s.id)!.endedAt).toBeDefined();
    expect(record(d, s.id)!.values).toEqual([]);
    expect(record(d, s.id)!.routines.map((r) => r.id)).toEqual(['A']);
  });

  it('a one-off task keeps none', () => {
    const d0 = world(seq('T', 'Call mum', [step('t', 'Call mum')], { named: false, task: true }));
    const s = begin(d0, 'T');
    const d = next(s.d, s.id);
    expect(readRun(d, s.id)!.endedAt).toBeDefined();
    expect('record' in d.runs[s.id]).toBe(false);
  });
});

describe('a record in a shape this version cannot read is kept and never written over', () => {
  const shapes: unknown[] = [{ v: 2, kept: 'a later version', values: [1] }, { v: 1, values: 'a later shape', extra: true }, 'text', [1, 2], { v: 1, notes: {} }, { v: 1, cut: 'x' }];
  for (const [i, later] of shapes.entries()) {
    it(`shape ${i}: values, notes, a pause and the end leave it bit for bit`, () => {
      const s = begin(world(seq('A', 'A', [step('a', 'Pick >pick'), step('b'), step('c')])), 'A');
      const kept = json(later);
      let d: Data = { ...s.d, runs: { ...s.d.runs, [s.id]: { ...s.d.runs[s.id], record: later } } };
      expect(readRecord(d.runs[s.id])).toBeUndefined();
      d = value(d, s.id, 'pick', 'red');
      d = ok(d, { kind: 'pause', runId: s.id, reason: 'x' });
      d = ok(d, { kind: 'reason', runId: s.id, text: 'xy' });
      d = ok(d, { kind: 'resume', runId: s.id });
      d = next(d, s.id, 3);
      expect(readRun(d, s.id)!.endedAt).toBeDefined();
      expect(json(d.runs[s.id].record)).toEqual(kept);
      expect(readRun(d, s.id)!.values.map((v) => v.items.join())).toEqual(['red']);
    });
  }

  it('a readable record keeps a field it does not know through appends and the end', () => {
    const s = begin(world(seq('A', 'A', [step('a', 'Pick >pick'), step('b')])), 'A');
    let d: Data = { ...s.d, runs: { ...s.d.runs, [s.id]: { ...s.d.runs[s.id], record: { v: 1, later: { x: 1 } } } } };
    d = value(d, s.id, 'pick', 'red');
    d = next(d, s.id, 2);
    expect(json(d.runs[s.id].record)).toMatchObject({ v: 1, later: { x: 1 } });
    expect(record(d, s.id)!.values).toHaveLength(1);
    expect(ids(d, s.id)).toEqual(['A']);
  });
});

describe('size', () => {
  it('a large call tree ends, keeps the first routines whole and in order, and names what was left out', () => {
    const step100 = (i: number, j: number) => step(`s${i}_${j}`, `${'word '.repeat(19)}${i}-${j}`);
    const all: Routine[] = [];
    for (let i = 0; i < 300; i++) {
      const items: Item[] = Array.from({ length: 20 }, (_, j) => step100(i, j));
      items.push(ref(`c${i}a`, `R${(i * 2 + 1) % 300}`), ref(`c${i}b`, `R${(i * 2 + 2) % 300}`));
      all.push(seq(`R${i}`, `Routine ${i}`, items));
    }
    const s = begin(world(...all), 'R0');
    const d = stop(s.d, s.id);
    expect(readRun(d, s.id)!.endedAt).toBeDefined();
    const rec = d.runs[s.id].record as { routines: Routine[]; cut: string[] };
    expect(JSON.stringify(rec.routines).length).toBeLessThanOrEqual(RECORD_LIMITS.routines);
    expect(rec.routines.length).toBeGreaterThan(2);
    expect(rec.routines.length).toBeLessThan(300);
    expect(rec.routines.slice(0, 3).map((r) => r.id)).toEqual(['R0', 'R1', 'R2']);
    for (const r of rec.routines) expect(r.items).toEqual(all.find((x) => x.id === r.id)!.items);
    expect(rec.cut).toContain('routines');
  });

  it('values stay within their limit, the earliest kept', () => {
    let raw = { id: 'r', routineId: 'A', startedAt: 'x' } as Data['runs'][string];
    const long = 'v'.repeat(900);
    for (let i = 0; i < 1500; i++) raw = withValue(raw, { name: `n${i}`, items: [long], seq: 'A', item: 'a', at: `t${i}`, trail: [{ seq: 'A', at: 'a', round: 1 }] });
    const rec = raw.record as { values: { name: string }[]; cut: string[] };
    expect(JSON.stringify(rec.values).length).toBeLessThanOrEqual(RECORD_LIMITS.values);
    expect(rec.values[0].name).toBe('n0');
    expect(rec.values.length).toBeLessThan(1500);
    expect(rec.cut).toEqual(['values']);
  });

  it('notes stay within their limit, each note capped', () => {
    let raw = { id: 'r', routineId: 'A', startedAt: 'x' } as Data['runs'][string];
    for (let i = 0; i < 400; i++) raw = withNote(raw, undefined, `${i} ${'n'.repeat(5000)}`, `t${i}`);
    const rec = raw.record as { notes: { text: string }[]; cut: string[] };
    expect(JSON.stringify(rec.notes).length).toBeLessThanOrEqual(RECORD_LIMITS.notes);
    expect(rec.notes[0].text.length).toBeLessThanOrEqual(2000);
    expect(rec.cut).toEqual(['notes']);
  });

  it('a whole record stays under the sum of its limits', () => {
    const big = Array.from({ length: 200 }, (_, i) => seq(`R${i}`, `R${i}`, Array.from({ length: 50 }, (_, j) => step(`s${j}`, 'x'.repeat(300)))));
    let raw = { id: 'r', routineId: 'R0', startedAt: 'x' } as Data['runs'][string];
    for (let i = 0; i < 2000; i++) raw = withValue(raw, { name: `n${i}`, items: ['v'.repeat(500)], seq: 'R0', item: 's', at: `t${i}`, trail: [] });
    for (let i = 0; i < 400; i++) raw = withNote(raw, undefined, 'n'.repeat(3000) + i, `t${i}`);
    raw = withSnapshot(raw, big, undefined, 'end');
    expect(JSON.stringify(raw.record).length).toBeLessThanOrEqual(RECORD_LIMITS.routines + RECORD_LIMITS.values + RECORD_LIMITS.notes + 1000);
  });
});

describe('no counts or totals', () => {
  it('a record holds only the fields v, values, notes, routines and cut, and no key that counts', () => {
    const { d, id } = drawn();
    const rec = d.runs[id].record as Record<string, unknown>;
    expect(Object.keys(rec).every((k) => ['v', 'values', 'notes', 'routines', 'cut'].includes(k))).toBe(true);
    const keys = (v: unknown, out: string[] = []): string[] => {
      if (Array.isArray(v)) v.forEach((x) => keys(x, out));
      else if (v && typeof v === 'object')
        for (const [k, x] of Object.entries(v)) {
          out.push(k);
          keys(x, out);
        }
      return out;
    };
    expect(keys({ values: rec.values, notes: rec.notes }).filter((k) => /count|total|length|size|number/i.test(k))).toEqual([]);
  });
});
