/**
 * B-20 slice 1: data written by the build BEFORE the execution record (`fixtures/golden/b20-*`, see the README there):
 * an ended run of "Ship" that called "Pack" (values given in both), a run ended by "End this run" with its pause note,
 * an open run of "Water the plants" with a value and a note, and ? as only an import could make there ? a run ended
 * with a `record` of a later version (`v: 2`) and an open run with a `record` of a later shape. The real persistence
 * module, against real SQLite, must load it exactly from every place it can be and write nothing by loading it; runs
 * with no record read as that build read them (`b20-old-build.json`); a record in a shape this build cannot read is
 * kept, bit for bit, through everything; a run ended by this build keeps its record, whatever is edited later.
 *
 * Expected values are the frozen files, the brief's Done when and the owner's notes, never this code's output.
 */
import { copyFileSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Settings } from '@/domain/migrate';
import { readRun as readRunOf } from '@/domain/run';
import type { Data } from '@/domain/types';

const env = vi.hoisted(() => {
  const ls = new Map<string, string>();
  const state = { dbPath: '', openError: undefined as Error | undefined, hangWrites: false };
  const localStorage = {
    get length() {
      return ls.size;
    },
    key: (i: number) => [...ls.keys()][i] ?? null,
    getItem: (k: string) => (ls.has(k) ? ls.get(k)! : null),
    setItem: (k: string, v: string) => void ls.set(k, String(v)),
    removeItem: (k: string) => void ls.delete(k),
  };
  (globalThis as { localStorage?: unknown }).localStorage = localStorage;
  return { ls, state, localStorage };
});

vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (k: string) => env.localStorage.getItem(k),
    setItem: async (k: string, v: string) => env.localStorage.setItem(k, v),
    removeItem: async (k: string) => env.localStorage.removeItem(k),
  },
}));
vi.mock('./expoDb', async () => {
  const { nodeDb } = await import('./nodeDb');
  return {
    openExpoDb: async () => {
      if (env.state.openError) throw env.state.openError;
      const db = nodeDb(env.state.dbPath);
      // "The tab dies mid-write": transactions opened while hangWrites is on never commit.
      return { ...db, transaction: (task: () => Promise<void>) => (env.state.hangWrites ? new Promise<void>(() => {}) : db.transaction(task)) };
    },
  };
});
vi.mock('./nativeBackup', () => ({ scheduleBackup: () => {} }));

const GOLDEN = join(__dirname, 'fixtures/golden');
const fixture = (name: string) => readFileSync(join(GOLDEN, name), 'utf8');
type Snapshot = { data: Data; settings: { [K in keyof Required<Settings>]: unknown } };
/** What the build before P-117 held. */

const BEFORE = JSON.parse(fixture('b20-expected.json')) as Snapshot;

const settle = () => new Promise((r) => setTimeout(r, 30));
const json = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** A fresh page load: new modules, new store, same storage. */
async function load() {
  vi.resetModules();
  const { startPersistence } = await import('./persistence');
  const { useStore } = await import('@/store/useStore');
  await startPersistence();
  return useStore;
}
type Store = Awaited<ReturnType<typeof load>>;

const shown = (store: Store): Snapshot => {
  const s = store.getState();
  return json({ data: s.data, settings: { showShading: s.showShading, recentSearches: s.recentSearches, leftAsIs: s.leftAsIs, whyOfferOff: s.whyOfferOff, firstRunDone: s.firstRunDone } });
};

/** What's saved, read straight from the database file (as another page would). */
async function onDisk(): Promise<Data> {
  const { nodeDb } = await import('./nodeDb');
  const { loadData } = await import('./repository');
  const db = nodeDb(env.state.dbPath);
  try {
    return json(await loadData(db));
  } finally {
    db.close();
  }
}
const useDatabase = () => copyFileSync(join(GOLDEN, 'b20-schema4.sqlite'), env.state.dbPath);

beforeEach(() => {
  env.ls.clear();
  env.state.openError = undefined;
  env.state.hangWrites = false;
  env.state.dbPath = join(mkdtempSync(join(tmpdir(), 'wanderment-b20-')), 'db.sqlite');
});
afterEach(async () => (await import('./persistence')).stopPersistence());



describe('data written by the build before P-117 loads exactly, wherever it is', () => {
  it('the database: opens and every record reads the same; nothing is rewritten by opening it', async () => {
    useDatabase();
    const before = readFileSync(env.state.dbPath);
    const store = await load();
    expect(store.getState().storage).toEqual({ state: 'ready', kind: 'sqlite' });
    expect(shown(store)).toEqual(BEFORE);
    await settle();
    expect(await onDisk()).toEqual(BEFORE.data);
    expect(readFileSync(env.state.dbPath).equals(before)).toBe(true);
  });

  it('the pending journal, over an empty database: replayed, cleared, and everything reads the same', async () => {
    env.ls.set('wanderment:journal', fixture('b20-journal.json'));
    let store = await load();
    expect(shown(store).data).toEqual(BEFORE.data);
    expect(env.ls.has('wanderment:journal')).toBe(false);
    expect(await onDisk()).toEqual(BEFORE.data);
    store = await load();
    expect(shown(store).data).toEqual(BEFORE.data);
  });

  it('the fallback blob: where SQLite can’t run it loads the same; once it can, it is moved in whole', async () => {
    env.state.openError = new Error('no OPFS');
    env.ls.set('wanderment', fixture('b20-fallback.json'));
    let store = await load();
    expect(store.getState().storage).toEqual({ state: 'ready', kind: 'local' });
    expect(shown(store).data).toEqual(BEFORE.data);
    (await import('./persistence')).stopPersistence();
    env.state.openError = undefined;
    store = await load();
    expect(store.getState().storage).toEqual({ state: 'ready', kind: 'sqlite' });
    expect(shown(store).data).toEqual(BEFORE.data);
    expect(await onDisk()).toEqual(BEFORE.data);
  });

  it('the backup: previewed, replaced, saved, the same after a reload; and exporting gives the same data back', async () => {
    let store = await load();
    const { previewImport, confirmImport } = await import('@/store/importBackup');
    const preview = previewImport(fixture('b20-backup.json'));
    expect(preview.incoming).toEqual(BEFORE.data);
    expect(confirmImport(preview).ok).toBe(true);
    await settle();
    expect(await onDisk()).toEqual(BEFORE.data);
    store = await load();
    expect(shown(store).data).toEqual(BEFORE.data);
    const { toBackup } = await import('@/domain/backup');
    expect(JSON.parse(toBackup(store.getState().data)).data).toEqual(BEFORE.data);
  });
});


type Record_ = Record<string, unknown>;
const OLD = JSON.parse(fixture('b20-old-build.json')) as Record<string, Record_>;
const SHIP = 'b20-004';
const PACK = 'b20-001';
const SHIP_RUN = 'b20-012';
const TIDY_RUN = 'b20-013';
const WATER_RUN = 'b20-014';
const LATER_ENDED = 'b20-later-ended';
const LATER_OPEN = 'b20-later-open';
const LATER = { ended: { v: 2, kept: 'a later version', values: [{ their: 'shape' }] }, open: { v: 1, values: 'a later shape', extra: { x: 1 } } };

describe('the frozen data holds what B-20 must read', () => {
  it('runs of the build before have no record; the two imported runs hold a record of a later shape', () => {
    const { runs } = BEFORE.data;
    for (const id of [SHIP_RUN, TIDY_RUN, WATER_RUN]) expect('record' in runs[id]).toBe(false);
    expect(runs[SHIP_RUN]).toMatchObject({ routineId: SHIP, endedBy: 'finished' });
    expect(runs[TIDY_RUN]).toMatchObject({ endedBy: 'done', reason: 'the phone rang' });
    expect(runs[LATER_ENDED].record).toEqual(LATER.ended);
    expect(runs[LATER_OPEN].record).toEqual(LATER.open);
  });

  it('this build reads a run with no record as that build read it, and the later shapes as no record', async () => {
    const { readRun } = await import('@/domain/run');
    const { readRecord } = await import('@/domain/record');
    const data = json(BEFORE.data);
    for (const id of [SHIP_RUN, TIDY_RUN, LATER_ENDED]) expect(json(readRun(data, id))).toEqual(OLD[id]);
    for (const id of [SHIP_RUN, TIDY_RUN, WATER_RUN, LATER_ENDED, LATER_OPEN]) expect(readRecord(data.runs[id])).toBeUndefined();
  });
});

describe('the build with the execution record keeps what it cannot read, and writes its own record', () => {
  it('through the store, against the frozen database: ending the open run with the later shape writes nothing over it, on disk too; an edit and Undo leave it', async () => {
    useDatabase();
    const store = await load();
    const s = () => store.getState();
    expect(s().pauseRun('p96-050')).toMatchObject({ ok: true });
    expect(s().resumeRun(LATER_OPEN)).toMatchObject({ ok: true });
    expect(s().typeValue(LATER_OPEN, 'p94-002', 'plant', 'a fern')).toMatchObject({ ok: true });
    expect(s().editRoutine('p94-001', { kind: 'reword', item: 'p94-003', text: 'Pour slowly' })).toMatchObject({ ok: true });
    expect(s().undoLast()).toBe(true);
    for (let i = 0; i < 8 && !s().data.runs[LATER_OPEN].endedAt; i++) expect(s().nextStep(LATER_OPEN)).toMatchObject({ ok: true });
    await settle();
    const disk = await onDisk();
    expect(disk.runs[LATER_OPEN].endedAt).toBeDefined();
    expect(disk.runs[LATER_OPEN].record).toEqual(LATER.open);
    expect(shown(store).data.runs[LATER_OPEN].record).toEqual(LATER.open);
  });

  it('the run ended with a later version?s record is unchanged by editing its routine, in memory and on disk', async () => {
    useDatabase();
    const store = await load();
    expect(store.getState().editRoutine('new-010', { kind: 'reword', item: (BEFORE.data.routines['new-010'].items as { id: string }[])[0].id, text: 'Sweep the top' })).toMatchObject({ ok: true });
    await settle();
    expect(shown(store).data.runs[LATER_ENDED]).toEqual(BEFORE.data.runs[LATER_ENDED]);
    expect((await onDisk()).runs[LATER_ENDED]).toEqual(BEFORE.data.runs[LATER_ENDED]);
  });

  it('a run started and ended by this build keeps a record that survives a reload and an edit of its routine', async () => {
    useDatabase();
    let store = await load();
    const s = () => store.getState();
    expect(s().pauseRun('p96-050')).toMatchObject({ ok: true });
    const started = s().startRoutine(SHIP);
    if (!started.ok || !started.runId) throw new Error('not started');
    const id = started.runId;
    const at = () => {
      const run = readRunOf(s().data, id)!;
      return run.frames[run.frames.length - 1].at!;
    };
    expect(s().typeValue(id, at(), 'date', 'Monday')).toMatchObject({ ok: true });
    for (let i = 0; i < 8 && !s().data.runs[id].endedAt; i++) {
      expect(s().nextStep(id)).toMatchObject({ ok: true });
    }
    await settle();
    const { readRecord } = await import('@/domain/record');
    const rec = readRecord((await onDisk()).runs[id])!;
    expect(rec.routines.map((r) => r.id)).toEqual([SHIP, PACK]);
    expect(rec.values.map((v) => v.name)).toEqual(['date']);
    const before = json(rec);
    expect(s().editRoutine(SHIP, { kind: 'rename', words: 'Ship it' })).toMatchObject({ ok: true });
    expect(s().editRoutine(PACK, { kind: 'removeRoutine' }).ok).toBeDefined();
    await settle();
    store = await load();
    expect(readRecord(shown(store).data.runs[id])).toEqual(before);
    expect(readRecord((await onDisk()).runs[id])).toEqual(before);
  });

  it('export then import of the whole frozen data is the same, and a replace of it with itself says identical', async () => {
    const store = await load();
    const { toBackup } = await import('@/domain/backup');
    const { previewImport, confirmImport } = await import('@/store/importBackup');
    expect(store.getState().replaceData(json(BEFORE.data))).toBe(true);
    const file = toBackup(store.getState().data, new Date('2026-11-29T10:30:00.000Z'));
    expect(JSON.parse(file).data).toEqual(BEFORE.data);
    const preview = previewImport(file);
    expect(preview.incoming).toEqual(BEFORE.data);
    expect(confirmImport(preview)).toMatchObject({ ok: false, reason: 'identical' });
    expect(JSON.parse(toBackup(preview.incoming, new Date('2026-11-29T10:30:00.000Z'))).data.runs[LATER_OPEN].record).toEqual(LATER.open);
  });
});
