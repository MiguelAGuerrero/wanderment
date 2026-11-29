/**
 * B-20 slice 1: the record an ended run keeps apart from its routine. Pure.
 *
 * `run.record` is one more field of the run's body (no table, no `DATA_VERSION` change):
 *   - `values`: every value a person gave, with where (the run's levels when it was typed), kept even when a
 *     for each round, Back or a Jump later cleared it from `run.values`. Written as they are given.
 *   - `notes`: the run's pause notes, as given.
 *   - `routines`: the routines the run touched, as stored when it ended (called routines included). Written once.
 *   - `cut`: names of the parts that hit their limit (whole items are left out, never cut in half). Names only.
 * A record in a shape this version cannot read (`v` not 1, or a part that is not a list) is locked: read as no
 * record, never written over. Fields it does not know are kept.
 */
import type { Frame } from './run';
import { nameKey, ValueEntry } from './values';
import type { Id, Routine, Run } from './types';

export const RECORD_V = 1;
/** Most characters (as JSON) each part may take. Past it, later items are left out and the part is named in `cut`. */
export const RECORD_LIMITS = { routines: 64000, values: 64000, notes: 16000 } as const;
/** Most characters one pause note keeps. */
const NOTE_MAX = 2000;

export type RecordPart = keyof typeof RECORD_LIMITS;

export interface Trail {
  seq: Id;
  at: Id | null;
  round: number;
  from?: Id;
  each?: number;
  eachText?: string;
}
export interface LoggedValue {
  name: string;
  items: string[];
  seq: Id;
  item: Id;
  words?: string;
  at: string;
  changedAt?: string;
  trail: Trail[];
}
export interface Note {
  at: string;
  text: string;
}
export interface RunRecord {
  v: 1;
  values: LoggedValue[];
  notes: Note[];
  routines: Routine[];
  cut: RecordPart[];
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string';
const size = (v: unknown) => JSON.stringify(v).length;
const norm = (s: string) => s.trim().slice(0, NOTE_MAX);

/** True when the run holds a record this version may write to: none yet, or one it can read. */
function writable(raw: Run): boolean {
  const r = raw.record;
  if (r === undefined) return true;
  if (!isObject(r) || r.v !== RECORD_V) return false;
  return (['values', 'notes', 'routines', 'cut'] as const).every((k) => r[k] === undefined || Array.isArray(r[k]));
}
export const recordWritable = writable;

const isLogged = (v: unknown): v is LoggedValue => isObject(v) && isText(v.name) && Array.isArray(v.items) && isText(v.at) && Array.isArray(v.trail);
const isNote = (v: unknown): v is Note => isObject(v) && isText(v.at) && isText(v.text);

/** The record as it can be read: undefined for none and for one this version cannot read (it stays in storage). */
export function readRecord(raw: Run | undefined): RunRecord | undefined {
  if (!raw || raw.record === undefined || !writable(raw)) return undefined;
  const r = raw.record as Record<string, unknown>;
  const list = <T,>(v: unknown, ok: (x: unknown) => x is T): T[] => (Array.isArray(v) ? v.filter(ok) : []);
  return {
    v: RECORD_V,
    values: list(r.values, isLogged),
    notes: list(r.notes, isNote),
    routines: list(r.routines, (x): x is Routine => isObject(x) && isText(x.id)),
    cut: list(r.cut, (x): x is RecordPart => x === 'routines' || x === 'values' || x === 'notes'),
  };
}

/** The levels a value was given at, as the run's frames when it was typed (the lists a level holds are left out). */
export const trailOf = (frames: Frame[]): Trail[] =>
  frames.map((f) => ({ seq: f.seq, at: f.at, round: f.round, ...(f.from !== undefined && { from: f.from }), ...(f.each !== undefined && { each: f.each }), ...(f.eachText !== undefined && { eachText: f.eachText }) }));

/** A value as it is logged: given at `level`, where the trail is the levels from the first down to it. */
export function loggedValue(e: ValueEntry, frames: Frame[], level: number): LoggedValue {
  return {
    name: e.name,
    items: [...e.items],
    seq: e.seq,
    item: e.item,
    ...(e.words !== undefined && { words: e.words }),
    at: e.at,
    ...(e.changedAt !== undefined && { changedAt: e.changedAt }),
    trail: trailOf(frames.slice(0, level + 1)),
  };
}
/** What makes one given value the same as another being typed over: its name, step's routine, when it was first given, its rounds. */
const identity = (v: LoggedValue) => [nameKey(v.name), v.seq, v.at, ...(Array.isArray(v.trail) ? v.trail.map((t) => `${t?.round}.${t?.each ?? ''}`) : [])].join('\u0000');
const sameValue = (v: unknown, id: string) => isLogged(v) && identity(v) === id;

function withPart(raw: Run, part: 'values' | 'notes', list: unknown[]): Run {
  const r = (isObject(raw.record) ? raw.record : {}) as Record<string, unknown>;
  const over = size(list) > RECORD_LIMITS[part];
  if (over) return cutOnly(raw, part);
  return { ...raw, record: { ...r, v: RECORD_V, [part]: list } };
}
function cutOnly(raw: Run, part: RecordPart): Run {
  const r = (isObject(raw.record) ? raw.record : {}) as Record<string, unknown>;
  const cut = Array.isArray(r.cut) ? (r.cut as unknown[]) : [];
  return cut.includes(part) && raw.record !== undefined ? raw : { ...raw, record: { ...r, v: RECORD_V, cut: [...cut, part] } };
}
const listOf = (raw: Run, part: 'values' | 'notes' | 'routines'): unknown[] => {
  const r = raw.record;
  return isObject(r) && Array.isArray(r[part]) ? (r[part] as unknown[]) : [];
};

/** A value given (or typed over): logged, replacing its own earlier entry; kept as it was when the limit is reached. */
export function withValue(raw: Run, logged: LoggedValue): Run {
  if (!writable(raw)) return raw;
  const id = identity(logged);
  const had = listOf(raw, 'values');
  const at = had.findIndex((v) => sameValue(v, id));
  const list = at < 0 ? [...had, logged] : had.map((v, i) => (i === at ? logged : v));
  return withPart(raw, 'values', list);
}
/** A value the person blanked by hand: taken out of the log. The engine clearing a value never calls this. */
export function withoutValue(raw: Run, logged: LoggedValue): Run {
  if (!writable(raw) || raw.record === undefined) return raw;
  const id = identity(logged);
  const had = listOf(raw, 'values');
  if (!had.some((v) => sameValue(v, id))) return raw;
  return withPart(raw, 'values', had.filter((v) => !sameValue(v, id)));
}

/** The pause note changed from `oldReason` to `newReason`: the last note is replaced or taken out when it is the old one, else a note is added. */
export function withNote(raw: Run, oldReason: unknown, newReason: string | undefined, now: string): Run {
  if (!writable(raw)) return raw;
  const next = newReason !== undefined && newReason.trim() ? norm(newReason) : undefined;
  const old = isText(oldReason) && oldReason.trim() ? norm(oldReason) : undefined;
  if (next === old) return raw;
  const had = listOf(raw, 'notes');
  const last = had[had.length - 1];
  const lastIsOld = old !== undefined && isNote(last) && last.text === old;
  if (next === undefined) return lastIsOld ? withPart(raw, 'notes', had.slice(0, -1)) : raw;
  const list = lastIsOld ? [...had.slice(0, -1), { ...(last as Note), text: next }] : [...had, { at: now, text: next }];
  return withPart(raw, 'notes', list);
}

/** At the end: the standing pause note (if not logged yet) and, once, the routines as they read now. */
export function withSnapshot(raw: Run, routines: Routine[], reason: unknown, now: string): Run {
  if (!writable(raw)) return raw;
  const notes = listOf(raw, 'notes');
  const last = notes[notes.length - 1];
  const standing = isText(reason) && reason.trim() ? norm(reason) : undefined;
  const out = standing !== undefined && !(isNote(last) && last.text === standing) ? withNote(raw, undefined, reason as string, now) : raw;
  if (Array.isArray(isObject(out.record) ? out.record.routines : undefined)) return out;
  const kept: unknown[] = [];
  let used = 2;
  let cut = false;
  for (const r of routines) {
    const { draft: _draft, ...body } = r as Routine & { draft?: unknown };
    const copy = JSON.parse(JSON.stringify(body)) as Routine;
    const n = size(copy) + (kept.length ? 1 : 0);
    if (used + n > RECORD_LIMITS.routines) {
      cut = true;
      break;
    }
    used += n;
    kept.push(copy);
  }
  const base = (isObject(out.record) ? out.record : {}) as Record<string, unknown>;
  const had = Array.isArray(base.cut) ? (base.cut as unknown[]) : [];
  return { ...out, record: { ...base, v: RECORD_V, routines: kept, ...((cut && !had.includes('routines')) || had.length ? { cut: cut && !had.includes('routines') ? [...had, 'routines'] : had } : {}) } };
}