/**
 * Routine executions (.kiro/specs/routine-executions): seeded walks over several open runs of one routine, the
 * label rule, removal with open runs, routine edits reaching every run, and the backup round trip.
 */
import { describe, expect, it } from 'vitest';
import { fromBackup, toBackup } from './backup';
import { namedWith, tileLine } from './goText';
import { migrateData } from './migrate';
import { homeQueue, homeTiles } from './runView';
import { editRoutine, Env, isRunning, openRuns, readRun, Result, runVerb, Verb } from './run';
import { Data, emptyData, Id, Routine } from './types';

const NOW = '2026-11-24T10:00:00.000Z';
let n = 0;
let clock = 0;
const env = (): Env => ({ now: new Date(Date.parse(NOW) + 1000 * ++clock).toISOString(), id: () => `e${++n}` });
let seed = 1;
const rnd = (k: number) => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return Math.floor(seed / 65536) % k;
};
const json = (v: unknown) => JSON.stringify(v);
const routine = (id: Id, items = 4): Routine => ({ id, words: id, named: true, createdAt: NOW, items: Array.from({ length: items }, (_, i) => ({ id: `${id}${i}`, text: `step ${i}` })), home: true });
/** Several open runs of R, made by Start, each left paused (the next Start gives up the status slot of the one before). */
function several(count: number, extra: Routine[] = []): { d: Data; ids: Id[] } {
  let d: Data = { ...emptyData(), routines: { R: routine('R'), ...Object.fromEntries(extra.map((r) => [r.id, r])) } };
  const ids: Id[] = [];
  for (let i = 0; i < count; i++) {
    const r = runVerb(d, { kind: 'start', routineId: 'R' }, env());
    expect(r.ok).toBe(true);
    d = runVerb(r.data, { kind: 'pause', runId: r.runId! }, env()).data;
    ids.push(r.runId!);
  }
  return { d, ids };
}
const stored = (d: Data, id: Id) => json(d.runs[id]);

describe('several open executions of one routine', () => {
  it('300 random walks: other open runs are never disturbed, at most one runs, a refused verb changes nothing', () => {
    let resumed = 0;
    let started = 0;
    for (let w = 0; w < 300; w++) {
      seed = w + 1;
      let { d } = several(1 + rnd(3));
      for (let step = 0; step < 25; step++) {
        if (!openRuns(d).length) d = runVerb(d, { kind: 'start', routineId: 'R' }, env()).data;
        const open = openRuns(d);
        const mine = open[rnd(open.length)];
        const other = open.filter((r) => r.id !== mine.id);
        const verbs: Verb[] = [
          { kind: 'start', routineId: 'R' },
          { kind: 'resume', runId: mine.id },
          { kind: 'next', runId: mine.id },
          { kind: 'done', runId: mine.id },
          { kind: 'back', runId: mine.id },
          { kind: 'pause', runId: mine.id, ...(rnd(2) && { reason: 'why' }) },
          { kind: 'reason', runId: mine.id, text: `note ${rnd(3)}` },
          { kind: 'setLabel', runId: mine.id, label: `label ${rnd(3)}` },
          { kind: 'jump', runId: mine.id, to: { path: [`R${rnd(4)}`] } },
        ];
        const verb = verbs[rnd(verbs.length)];
        const before = d;
        const out: Result = runVerb(d, verb, env());
        const label = `walk ${w} step ${step} ${json(verb)}`;
        if (!out.ok) {
          expect(out.data, `${label}: refused, so untouched`).toBe(before);
          // Property 3: a start is refused only by what is running.
          if (verb.kind === 'start') expect(out.reason, label).toBe('running');
          continue;
        }
        d = out.data;
        // Property 12: at most one runs.
        expect(openRuns(d).filter((r) => isRunning(d, r)).length, `${label}: one running`).toBeLessThanOrEqual(1);
        const running = open.find((r) => isRunning(before, r));
        if (verb.kind === 'start' && running) {
          // Property 2's exception: Start while the run it made is running answers with that run (a double tap).
          expect(out.runId, label).toBe(running.id);
          expect(d, label).toBe(before);
        } else if (verb.kind === 'start') {
          started++;
          // Properties 1 and 2: a new run; every other open run is as it was, but for giving up the running status.
          expect(out.runId && before.runs[out.runId], `${label}: a new run`).toBeUndefined();
          for (const r of open) expect(json({ ...d.runs[r.id], status: undefined }), `${label}: ${r.id} undisturbed`).toBe(json({ ...before.runs[r.id], status: undefined }));
        } else {
          // Property 4: a verb on one execution writes only that execution (and gives up the status of another on Resume).
          for (const r of other) expect(json({ ...d.runs[r.id], status: undefined }), `${label}: ${r.id} untouched`).toBe(json({ ...before.runs[r.id], status: undefined }));
          expect(Object.keys(d.runs).sort(), label).toEqual(Object.keys(before.runs).sort());
        }
        // Property 5: Resume makes exactly the chosen run the running one.
        if (verb.kind === 'resume') {
          resumed++;
          expect(isRunning(d, readRun(d, mine.id)!), `${label}: the chosen run runs`).toBe(true);
        }
      }
    }
    expect(resumed).toBeGreaterThan(100);
    expect(started).toBeGreaterThan(100);
  });

  it('Start is refused for an empty routine, a removed routine, and while another routine runs', () => {
    let d: Data = { ...emptyData(), routines: { E: { ...routine('E'), items: [] }, G: { ...routine('G'), removedAt: NOW }, R: routine('R'), S: routine('S') } };
    expect(runVerb(d, { kind: 'start', routineId: 'E' }, env()).reason).toBe('empty');
    expect(runVerb(d, { kind: 'start', routineId: 'G' }, env()).reason).toBe('gone');
    d = runVerb(d, { kind: 'start', routineId: 'S' }, env()).data;
    const refused = runVerb(d, { kind: 'start', routineId: 'R' }, env());
    expect(refused.reason).toBe('running');
    expect(refused.data).toBe(d);
  });
});

describe('Execution_Label', () => {
  const SIZES = ['', '   ', 'a', 'x'.repeat(60), 'y'.repeat(61), 'z'.repeat(200), '  spaced   out \t words  ', 'é'.repeat(59) + ' ' + 'q'];
  it('120 seeded strings are stored trimmed, collapsed and capped at 60, or not at all', () => {
    const { d, ids } = several(1);
    for (let i = 0; i < 120; i++) {
      seed = i + 7;
      const typed = i < SIZES.length ? SIZES[i] : Array.from({ length: rnd(90) }, () => ['a', 'b', ' ', '  ', '\t', '\n'][rnd(6)]).join('');
      const out = runVerb(d, { kind: 'setLabel', runId: ids[0], label: typed }, env());
      expect(out.ok).toBe(true);
      const want = typed.replace(/\s+/g, ' ').trim().slice(0, 60).trim();
      const got = out.data.runs[ids[0]].label;
      expect(got, json(typed)).toBe(want || undefined);
      if (!want) expect('label' in out.data.runs[ids[0]], json(typed)).toBe(false);
      else expect(got!.length).toBeLessThanOrEqual(60);
    }
  });

  it('an exactly 60-character label is kept whole; Undo is the app\'s diff, and an unchanged label is no change', () => {
    const { d, ids } = several(2);
    const sixty = 'k'.repeat(60);
    const a = runVerb(d, { kind: 'setLabel', runId: ids[0], label: sixty }, env());
    expect(a.data.runs[ids[0]].label).toBe(sixty);
    expect(stored(a.data, ids[1])).toBe(stored(d, ids[1]));
    const same = runVerb(a.data, { kind: 'setLabel', runId: ids[0], label: sixty }, env());
    expect(same.data).toBe(a.data);
    const cleared = runVerb(a.data, { kind: 'setLabel', runId: ids[0], label: '  ' }, env());
    expect('label' in cleared.data.runs[ids[0]]).toBe(false);
  });

  it('two Starts in a row from an idle state give two distinct run ids', () => {
    const { ids } = several(2);
    expect(new Set(ids).size).toBe(2);
  });
});

describe('removing a routine with open executions', () => {
  it('is refused with the number of open runs (1 and 3)', () => {
    for (const k of [1, 3]) {
      const { d } = several(k);
      const out = editRoutine(d, 'R', { kind: 'removeRoutine' }, env());
      expect(out.ok).toBe(false);
      expect(out.reason).toBe('has-run');
      expect(out.openCount).toBe(k);
      expect(out.data).toBe(d);
    }
  });
});

describe('a routine edit reaches every open execution', () => {
  it('120 seeded edits across 2 to 4 runs: renamed values everywhere, a run on a removed step moves on, one write', () => {
    for (let w = 0; w < 120; w++) {
      seed = w + 11;
      const R: Routine = { ...routine('R', 4), items: [{ id: 'R0', text: 'ask {who}', out: 'who' }, { id: 'R1', text: 'say hi to {who}' }, { id: 'R2', text: 'two' }, { id: 'R3', text: 'three' }] };
      let { d, ids } = several(2 + rnd(3), []);
      d = { ...d, routines: { R } };
      // Put each run on a step and give it a value.
      for (const id of ids) {
        const to = `R${rnd(4)}`;
        const j = runVerb(d, { kind: 'jump', runId: id, to: { path: [to] } }, env());
        d = j.ok ? j.data : d;
        const v = runVerb(d, { kind: 'value', runId: id, name: 'who', text: `v${rnd(9)}` }, env());
        d = v.ok ? v.data : d;
      }
      const edit = rnd(3);
      const before = d;
      const out =
        edit === 0
          ? editRoutine(d, 'R', { kind: 'renameValue', from: 'who', to: 'person' }, env())
          : edit === 1
            ? editRoutine(d, 'R', { kind: 'addStep', text: 'extra', after: 'R1' }, env())
            : editRoutine(d, 'R', { kind: 'remove', item: `R${1 + rnd(3)}` }, env());
      if (!out.ok) {
        expect(out.data).toBe(before);
        continue;
      }
      for (const id of ids) {
        const r = readRun(out.data, id)!;
        expect(r.endedAt, 'no run ends').toBeUndefined();
        const items = out.data.routines.R.items as { id: string }[];
        expect(items.some((i) => i.id === r.frames[0].at), `run ${id} stands on a step that is there`).toBe(true);
        if (edit === 0) for (const v of r.values) expect(v.name, 'renamed in every run').not.toBe('who');
      }
      expect(Object.keys(out.data.runs).sort()).toEqual(Object.keys(before.runs).sort());
    }
  });
});

describe('backup with several open executions', () => {
  it('120 seeded worlds: export, import, export again is the same, with every run, label, place and value', () => {
    for (let w = 0; w < 120; w++) {
      seed = w + 3;
      let { d, ids } = several(2 + rnd(3));
      for (const id of ids) {
        if (rnd(2)) d = runVerb(d, { kind: 'setLabel', runId: id, label: `run ${rnd(9)}` }, env()).data;
        const to = runVerb(d, { kind: 'jump', runId: id, to: { path: [`R${rnd(4)}`] } }, env());
        if (to.ok) d = to.data;
      }
      const at = new Date(NOW);
      const first = toBackup(d, at);
      const back = fromBackup(first);
      expect(toBackup(back, at)).toBe(first);
      for (const id of ids) {
        expect(back.runs[id], `run ${id} is imported`).toBeDefined();
        expect(json(back.runs[id])).toBe(json(d.runs[id]));
      }
    }
  });
});

describe('a run without a label, and a malformed one', () => {
  const at = NOW;
  const base = { routines: { r1: { id: 'r1', words: 'Report', named: true, createdAt: at, items: [{ id: 'a', text: 'Write' }] } } };
  const run = (extra: Record<string, unknown> = {}) => ({ id: 'n1', routineId: 'r1', startedAt: at, frames: [{ seq: 'r1', at: 'a', round: 1 }], changes: [], ...extra });
  const read = (extra: Record<string, unknown>) => migrateData(JSON.parse(JSON.stringify({ version: 2, threads: {}, activities: {}, ...base, runs: { n1: run(extra) } })));
  it('a run from before reads with no label, and a label is kept and survives an edit of another field', () => {
    const d = read({});
    expect('label' in d.runs.n1).toBe(false);
    expect(fromBackup(toBackup(d, new Date(at)))).toEqual(d);
    const named = read({ label: 'Mural' });
    expect(named.runs.n1.label).toBe('Mural');
    const paused = runVerb(named, { kind: 'reason', runId: 'n1', text: 'x' }, env());
    expect(paused.data.runs.n1.label).toBe('Mural');
  });
  it('a label that is not text is refused as a malformed run', () => {
    for (const label of [3, null, true, ['a'], { a: 1 }]) expect(() => read({ label }), JSON.stringify(label)).toThrow();
  });
});

describe('views: one tile and one queue row per open execution', () => {
  it('150 seeded worlds of 0 to 3 runs per routine: the counts match, row keys are distinct, ending one leaves the rest', () => {
    for (let w = 0; w < 150; w++) {
      seed = w + 5;
      let d: Data = { ...emptyData(), routines: { R: routine('R'), S: routine('S'), T: { ...routine('T'), home: false } } };
      const counts: Record<string, number> = { R: rnd(4), S: rnd(4), T: rnd(4) };
      const made: Id[] = [];
      for (const rid of ['R', 'S', 'T']) {
        for (let i = 0; i < counts[rid]; i++) {
          const s = runVerb(d, { kind: 'start', routineId: rid }, env());
          d = runVerb(s.data, { kind: 'pause', runId: s.runId! }, env()).data;
          made.push(s.runId!);
        }
      }
      const open = openRuns(d).length;
      const queue = homeQueue(d);
      expect(queue.length, 'queue rows').toBe(open);
      expect(new Set(queue.map((t) => t.row)).size, 'distinct row keys').toBe(open);
      const tiles = homeTiles(d).filter((t) => t.runId);
      expect(tiles.length, 'tiles with a run').toBe(open);
      if (!made.length) continue;
      const gone = made[rnd(made.length)];
      const ended = runVerb(d, { kind: 'done', runId: gone, whole: true }, env());
      if (!ended.ok) continue;
      expect(homeQueue(ended.data).map((t) => t.runId).sort(), 'only its row is gone').toEqual(queue.map((t) => t.runId).filter((x) => x !== gone).sort());
      const routineId = d.runs[gone].routineId;
      expect(ended.data.routines[routineId], 'the routine is untouched').toEqual(d.routines[routineId]);
    }
  });
});

describe('how a run is named', () => {
  it('names the routine, then its label when it has one', () => {
    const t = { routineId: 'R', name: 'Apply to Acme', state: 'paused', current: false, action: 'resume', hue: 0, at: 'Write', runId: 'x' } as const;
    expect(tileLine({ ...t }).says).toContain('Apply to Acme');
    expect(namedWith('Apply to Acme')).toBe('Apply to Acme');
    expect(namedWith('Apply to Acme', 'Globex')).toBe('Apply to Acme, Globex');
    expect(tileLine({ ...t, label: 'Globex' }).spoken).toContain('Apply to Acme, Globex');
    expect(tileLine({ ...t }).spoken).not.toContain('Globex');
  });
});
