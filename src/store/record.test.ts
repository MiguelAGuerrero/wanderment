/**
 * B-20 slice 1 through the store: a run ended through the verbs the screens use keeps its record; Undo of an end takes
 * the record's routines away (an earlier value and note stay); export, import, backup and a hand-over keep a record as
 * it is (a later shape included, never written over); and an import that holds records is not refused as malformed.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { fromBackup, toBackup } from '@/domain/backup';
import { applyUndo, undoEntry } from '@/domain/diff';
import { readRecord } from '@/domain/record';
import { readRun } from '@/domain/run';
import { planImport } from '@/domain/importPlan';
import { Data, emptyData, Id } from '@/domain/types';
import { confirmImport, previewImport } from './importBackup';
import { useStore } from './useStore';
const st = () => useStore.getState();
const at = '2026-11-01T00:00:00.000Z';
const seeded = (): Data => ({
  ...emptyData(),
  routines: {
    I: { id: 'I', words: 'Improve my routine', named: true, createdAt: at, items: [{ id: 'doubts', text: 'List out my doubts', out: 'concerns' }, { id: 'c', ref: 'R', words: 'Research' }, { id: 'decide', text: 'Decide using {findings}' }] },
    R: { id: 'R', words: 'Research', named: true, createdAt: at, items: [{ id: 'look', text: 'Look into {concerns}' }, { id: 'note', text: 'Note what I found', out: 'findings' }] },
  },
});
const started = (routineId: Id) => {
  const r = st().startRoutine(routineId);
  if (!r.ok || !r.runId) throw new Error('not started');
  return r.runId;
};
const rec = (id: Id, data = st().data) => readRecord(data.runs[id]);
beforeEach(() => {
  useStore.setState({ data: seeded(), undo: undefined, toast: undefined, runNotice: undefined, toVerb: undefined, storage: { state: 'ready', kind: 'sqlite' } });
});

/** A run of I that called R, ended by "End this run" (paused first), with a value and a note. */
const ended = () => {
  const id = started('I');
  expect(st().typeValue(id, 'doubts', 'concerns', 'time')).toMatchObject({ ok: true });
  expect(st().nextStep(id)).toMatchObject({ ok: true });
  expect(st().pauseRun(id, 'the kettle')).toMatchObject({ ok: true });
  expect(st().endRun(id)).toMatchObject({ ok: true });
  return id;
};

describe('ending a run through the store', () => {
  it('End this run writes the record: both routines, the value, the note', () => {
    const id = ended();
    expect(readRun(st().data, id)!.endedAt).toBeDefined();
    expect(rec(id)!.routines.map((r) => r.id)).toEqual(['I', 'R']);
    expect(rec(id)!.values.map((v) => `${v.name}=${v.items.join()}`)).toEqual(['concerns=time']);
    expect(rec(id)!.notes.map((n) => n.text)).toEqual(['the kettle']);
  });

  it('editing the routine through the store leaves the record, and Undo of that edit does too', () => {
    const id = ended();
    const before = JSON.parse(JSON.stringify(st().data.runs[id].record));
    expect(st().editRoutine('I', { kind: 'reword', item: 'decide', text: 'Choose' })).toMatchObject({ ok: true });
    expect(JSON.parse(JSON.stringify(st().data.runs[id].record))).toEqual(before);
    expect(st().undoLast()).toBe(true);
    expect(JSON.parse(JSON.stringify(st().data.runs[id].record))).toEqual(before);
  });

  it('an end is final in the store (no Undo), and the record stays as written', () => {
    const id = started('R');
    expect(st().typeValue(id, 'look', 'concerns', 'time')).toMatchObject({ ok: true });
    expect(st().pauseRun(id, 'tea')).toMatchObject({ ok: true });
    expect(st().resumeRun(id)).toMatchObject({ ok: true });
    expect(st().nextStep(id)).toMatchObject({ ok: true });
    expect(st().nextStep(id)).toMatchObject({ ok: true });
    expect(readRun(st().data, id)!.endedAt).toBeDefined();
    const kept = JSON.stringify(st().data.runs[id]);
    expect(st().undo).toBeUndefined();
    expect(st().undoLast()).toBe(true);
    expect(JSON.stringify(st().data.runs[id])).toBe(kept);
  });

  it('the diff Undo of an end (the engine?s own entry) returns the run open without its routines, its earlier value and note kept', () => {
    const id = started('R');
    expect(st().typeValue(id, 'look', 'concerns', 'time')).toMatchObject({ ok: true });
    expect(st().pauseRun(id, 'tea')).toMatchObject({ ok: true });
    expect(st().resumeRun(id)).toMatchObject({ ok: true });
    expect(st().nextStep(id)).toMatchObject({ ok: true });
    const before = st().data;
    expect(st().nextStep(id)).toMatchObject({ ok: true });
    const after = st().data;
    const back = applyUndo(after, undoEntry(before, after));
    expect(readRun(back, id)!.endedAt).toBeUndefined();
    expect(JSON.parse(JSON.stringify(back.runs[id]))).toEqual(JSON.parse(JSON.stringify(before.runs[id])));
    expect(rec(id, back)!.routines).toEqual([]);
    expect(rec(id, back)!.values.map((v) => v.name)).toEqual(['concerns']);
    expect(rec(id, back)!.notes.map((n) => n.text)).toEqual(['tea']);
    expect(rec(id, after)!.routines.map((r) => r.id)).toEqual(['R']);
  });
});

describe('export, import and backup keep the record', () => {
  it('export, import, export is byte-identical, and the preview of the same backup says unchanged', () => {
    const id = ended();
    const now = new Date('2026-11-29T10:00:00.000Z');
    const file = toBackup(st().data, now);
    const back = fromBackup(file);
    expect(back.runs[id].record).toEqual(st().data.runs[id].record);
    expect(toBackup(back, now)).toBe(file);
    expect(previewImport(file).plan.identical).toBe(true);
    expect(planImport(st().data, back).runs).toMatchObject({ added: 0, removed: 0, changed: 0 });
  });

  it('a backup whose record is in a later shape is not refused, replaces, and exports unchanged', () => {
    const id = ended();
    const file = JSON.parse(toBackup(st().data, new Date('2026-11-29T10:00:00.000Z')));
    const later = { v: 2, kept: 'a later version', values: 'x' };
    file.data.runs[id].record = later;
    const text = JSON.stringify(file);
    const preview = previewImport(text);
    expect(preview.plan.runs.changed).toBe(1);
    expect(confirmImport(preview)).toMatchObject({ ok: true });
    expect(st().data.runs[id].record).toEqual(later);
    expect(rec(id)).toBeUndefined();
    expect(JSON.parse(toBackup(st().data)).data.runs[id].record).toEqual(later);
  });

  it('a hand-over (data taken back from storage by another tab) keeps a record, and a record of a later shape bit for bit', () => {
    const id = ended();
    const other = started('R');
    const data = JSON.parse(JSON.stringify(st().data)) as Data;
    data.runs[other] = { ...data.runs[other], record: { v: 3, anything: [1, { two: 2 }] } };
    expect(st().refreshData(data, {} as never, false)).toBe(true);
    expect(st().data.runs[id].record).toEqual(data.runs[id].record);
    expect(st().data.runs[other].record).toEqual({ v: 3, anything: [1, { two: 2 }] });
  });
});
