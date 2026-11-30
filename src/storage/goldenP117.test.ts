/**
 * P-117: data written by the build BEFORE the work queue (`fixtures/golden/p117-*`, see the README there) — in the shapes
 * P-117 writes, as only an import could make there: two one-off tasks ("Buy milk", "Return the library books": an
 * unnamed routine with `task: true` and one step, and its run with no status), a task already done ("Post the letter"),
 * a routine pushed ("Research": a run with no status at its first step), a part pushed (`queued` on "Get better at
 * hands"' run: "Study the wrist…"), and a `queued` in a later shape ("Draw a piece"). That build then moved Get better at
 * hands to the top and resumed and finished Buy milk (its runner's Done, final there). The real persistence module,
 * against real SQLite, must load it exactly from every place it can be and write nothing by loading it; the work queue
 * reads it; `p117-old-build.json` is what that build SHOWED: tasks as rows "at <words>" — never on My routines.
 *
 * Expected values are the frozen files, the roadmap's Done when and the owner's notes, never this code's output.
 */
import { copyFileSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Settings } from '@/domain/migrate';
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

const BEFORE = JSON.parse(fixture('p117-expected.json')) as Snapshot;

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
const useDatabase = () => copyFileSync(join(GOLDEN, 'p117-schema4.sqlite'), env.state.dbPath);

beforeEach(() => {
  env.ls.clear();
  env.state.openError = undefined;
  env.state.hangWrites = false;
  env.state.dbPath = join(mkdtempSync(join(tmpdir(), 'wanderment-p117-')), 'db.sqlite');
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
    env.ls.set('wanderment:journal', fixture('p117-journal.json'));
    let store = await load();
    expect(shown(store).data).toEqual(BEFORE.data);
    expect(env.ls.has('wanderment:journal')).toBe(false);
    expect(await onDisk()).toEqual(BEFORE.data);
    store = await load();
    expect(shown(store).data).toEqual(BEFORE.data);
  });

  it('the fallback blob: where SQLite can’t run it loads the same; once it can, it is moved in whole', async () => {
    env.state.openError = new Error('no OPFS');
    env.ls.set('wanderment', fixture('p117-fallback.json'));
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
    const preview = previewImport(fixture('p117-backup.json'));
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

type OldRow = { name: string; runId: string; state: string; line: string; path: string[]; action: string; current: boolean };
type OldView = { home: OldRow[]; routines: string[]; runner?: { name: string; words: string; next: string } };
const OLD = JSON.parse(fixture('p117-old-build.json')) as Record<string, OldView>;
const HANDS = 'p99-006';
const PIECE = 'p99-007';

describe('the frozen data itself holds what P-117 must read', () => {
  it('two tasks open (an unnamed routine with `task` and one step, its run with no status), one done; a pushed run; a pushed part; a `queued` of a later shape', () => {
    const { routines, runs } = BEFORE.data;
    expect(routines['p117-books']).toMatchObject({ words: 'Return the library books', named: false, task: true, items: [{ id: 'p117-books-step', text: 'Return the library books' }] });
    expect(runs['p117-books-run']).toMatchObject({ routineId: 'p117-books', frames: [{ seq: 'p117-books', at: 'p117-books-step', round: 1 }] });
    expect(runs['p117-books-run'].status).toBeUndefined();
    expect(runs['p117-milk-run']).toMatchObject({ endedBy: 'finished' });
    expect(runs['p117-done-run']).toMatchObject({ endedBy: 'done' });
    expect(runs['p117-pushed']).toMatchObject({ routineId: 'p98-001', frames: [{ seq: 'p98-001', at: 'p98-002' }] });
    expect(runs[HANDS].queued).toEqual([{ part: 'p99-study', queue: Date.parse('2026-11-28T15:30:00.000Z') + 4 }]);
    expect(runs[PIECE].queued).toEqual({ later: ['a shape this version does not know'] });
  });

  it('what that build showed: each task a row "at <words>" with Resume, never on My routines; its runner the one step, whose Next was Done', () => {
    const at = (v: OldView, name: string) => v.home.find((r) => r.name === name);
    expect(at(OLD.home, 'Buy milk')).toMatchObject({ line: 'at Buy milk', state: 'paused', action: 'resume', path: ['Buy milk'] });
    expect(at(OLD.home, 'Return the library books')).toMatchObject({ line: 'at Return the library books' });
    expect(at(OLD.home, 'Post the letter')).toBeUndefined();
    expect(OLD.home.home.map((r) => r.name).slice(-3)).toEqual(['Buy milk', 'Return the library books', 'Research']);
    for (const v of Object.values(OLD).filter((x) => x.routines)) expect(v.routines.filter((w) => /milk|library|letter/i.test(w))).toEqual([]);
    expect(OLD.runnerMilk.runner).toMatchObject({ name: 'Buy milk', words: 'Buy milk', next: 'done' });
    expect(OLD.milkDone.home.map((r) => r.name)).not.toContain('Buy milk');
    // Its move to the top kept the field it did not know.
    expect(OLD.moved.home[0].name).toBe('Get better at hands');
  });
});

describe('the build with the work queue reads that data', () => {
  it('home: the rows in the order that build showed them, the task a task, the pushed part a row of its own at the end; the next row marked', async () => {
    const { homeQueue } = await import('@/domain/runView');
    const { tileLine } = await import('@/domain/goText');
    const data = json(BEFORE.data);
    const rows = homeQueue(data);
    const runs = rows.filter((r) => !r.queuedPart);
    // Read as that build was captured (2026-11-28, UTC): a wait's line says its day relative to now and to the local day ("since today"), so a fixed clock and zone.
    const zone = process.env.TZ;
    process.env.TZ = 'UTC';
    try {
      const then = new Date('2026-11-28T15:30:00.000Z');
      expect(runs.map((r) => [r.name, tileLine(r, then).line])).toEqual(OLD.milkDone.home.map((r) => [r.name, r.line]));
    } finally {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    }
    expect(rows.find((r) => r.name === 'Return the library books')).toMatchObject({ task: true, at: 'Return the library books' });
    expect(rows.filter((r) => r.task).map((r) => r.name)).toEqual(['Return the library books']);
    expect(rows.at(-1)).toMatchObject({ name: 'Get better at hands', queuedPart: 'p99-study', part: 'Study: hand anatomy, chapter 3', at: 'Study: hand anatomy, chapter 3', path: ['Get better at hands', 'In any order'] });
    // The top row (Get better at hands, paused) is next.
    expect(rows.filter((r) => r.next).map((r) => r.name)).toEqual(['Get better at hands']);
    expect(rows[0].next).toBe(true);
    // The later shape's run: its own row only.
    expect(rows.filter((r) => r.runId === PIECE)).toHaveLength(1);
  });

  it('My routines never lists a task', async () => {
    const { myRoutines } = await import('@/domain/routines');
    expect(myRoutines(json(BEFORE.data)).map((r) => r.name)).toEqual(OLD.milkDone.routines);
  });

  it('through the store, against the frozen database: the task’s Done takes it off and Undo brings it back on disk; a move writes only order fields; the later shape is kept', async () => {
    useDatabase();
    const store = await load();
    const s = () => store.getState();
    expect(s().taskOff('p117-books-run', 'done')).toMatchObject({ ok: true });
    await settle();
    expect((await onDisk()).runs['p117-books-run']).toMatchObject({ endedBy: 'done' });
    expect(s().undoLast()).toBe(true);
    await settle();
    expect(await onDisk()).toEqual(BEFORE.data);
    // The pushed part to the top: only `queue` and `queued` numbers change.
    expect(s().moveInQueue(HANDS, 'top', 'p99-study')).toMatchObject({ ok: true });
    await settle();
    const moved = await onDisk();
    for (const id of Object.keys(BEFORE.data.runs)) {
      const { queue: _a, queued: _b, ...now } = moved.runs[id];
      const { queue: _c, queued: _d, ...was } = BEFORE.data.runs[id];
      expect(now).toEqual(was);
    }
    expect(moved.runs[PIECE].queued).toEqual(BEFORE.data.runs[PIECE].queued);
    expect(moved.routines).toEqual(BEFORE.data.routines);
    expect(moved.threads).toEqual(BEFORE.data.threads);
    expect(moved.activities).toEqual(BEFORE.data.activities);
    expect(s().undoLast()).toBe(true);
    await settle();
    expect(await onDisk()).toEqual(BEFORE.data);
  });
});
