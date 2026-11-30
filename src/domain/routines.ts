/**
 * P-97 (owner, 2026-11-26: "tags and alphabetical sorting might be good start in a 'my routines' page"; "a way
 * of cleanly organizing" home): what My routines and home read. Pure selectors over the engine, as runView.ts:
 * nothing here writes or throws.
 *
 * - **My routines** lists every named routine that is not removed, A–Z by letter alone (case and accents never
 *   move a name), under letter headings; Find matches part of a name or a tag; chosen tags narrow it (all of
 *   them must be on a routine).
 * - **Home** shows only the runs going — running, paused, waiting — told apart by structure: **Ongoing** when
 *   the routine has no end (an "until I'm done" repeat at its top level), else **Finishing**. A routine with
 *   nothing going is on My routines, not home (its stored `home` flag is kept as it is and no longer read here).
 */
import { tileLine } from './goText';
import { callIO, isRunning, openRuns, readRoutine, readRun, RunState, Seq, view } from './run';
import { homeShown, homeTiles, routineHue, Tile } from './runView';
import { fold, tagKey, tagsOf, tagsWritable } from './tags';
import { Data, emptyData, Id, Routine } from './types';

export { addTags, fold, tagKey, tagsOf, tagsWritable, tidyTag } from './tags';

/** One open execution of a routine, as My routines offers it. */
export interface Execution {
  runId: Id;
  /** Its Execution_Label, if it has one. */
  label?: string;
  startedAt: string;
  going?: string;
  /** It is the one running. */
  running?: boolean;
}

/** One row of My routines. */
export interface RoutineRow {
  routineId: Id;
  name: string;
  /** Its colour (as its tile and note). */
  hue: number;
  /** Its tags, as typed (no "#"). */
  tags: string[];
  /** The names its steps give (its steps broken down included), each once, in order. */
  gives: string[];
  /** The names its steps read that nothing in it gives: it asks for them when run. */
  asks: string[];
  /** No steps yet: there is nothing to start. */
  empty?: true;
  /**
   * Every open execution of it, oldest first, each resumable on its own (none: nothing is going). `going` is that
   * execution in words — "running, at <step>", "paused at <step>", "waiting for <words> · since <day>".
   */
  executions: Execution[];
  /** P-97 audit F5: the execution in view in words (the one running, else the oldest): what the row says. */
  going?: string;
  /** P-97 audit F4: its stored tags are in a shape this version cannot keep: Tags… is not offered. */
  tagsLocked?: true;
}

/** Compared by letter alone: without case or accents, digits by value ("2" before "10"). */
const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

/** A–Z: by letter alone (folded: Æ with A, ß with S), then as written, then by id (so the order never depends on how they were read). */
export const byName = (a: { name: string; routineId: Id }, b: { name: string; routineId: Id }): number =>
  collator.compare(fold(a.name.trim()), fold(b.name.trim())) || (a.name < b.name ? -1 : a.name > b.name ? 1 : a.routineId < b.routineId ? -1 : a.routineId > b.routineId ? 1 : 0);

/** A name's heading: its first letter, without its accent, in capitals; a name that starts with anything else, "#". */
export function letterOf(name: string): string {
  const first = Array.from(fold(name.trim()))[0] ?? '';
  return /\p{L}/u.test(first) ? first.toLocaleUpperCase('en') : '#';
}

/** What a routine gives and asks: its own steps and its steps broken down — P-98: and what its calls give and ask (`callIO`). */
function givesAndAsks(data: Data, s: Seq): { gives: string[]; asks: string[] } {
  const io = callIO(data, s.id);
  return { gives: [...io.gives], asks: [...io.asks] };
}

/** My routines: every named routine that is not removed, A–Z. */
export function myRoutines(data: Data): RoutineRow[] {
  const going = new Map<Id, RunState[]>();
  for (const r of openRuns(data)) going.set(r.routineId, [...(going.get(r.routineId) ?? []), r]);
  const tiles = new Map(homeTiles(data).map((t) => [t.runId, t]));
  const said = (runId: Id): string | undefined => {
    const t = tiles.get(runId);
    if (!t) return undefined;
    const l = tileLine(t).line;
    return t.state === 'running' ? ['running', l].filter(Boolean).join(', ') : t.state === 'paused' ? ['paused', l].filter(Boolean).join(' ') : l || undefined;
  };
  return Object.keys(data.routines)
    .map((id) => readRoutine(data, id))
    .filter((s): s is Seq => !!s && s.named && !s.removedAt)
    .map((s): RoutineRow => {
      // Oldest first (by when started, then id, so the order never depends on how they were read).
      const executions = (going.get(s.id) ?? [])
        .slice()
        .sort((a, b) => (a.startedAt < b.startedAt ? -1 : a.startedAt > b.startedAt ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
        .map((r): Execution => {
          return { runId: r.id, ...(r.label && { label: r.label }), startedAt: r.startedAt, ...(said(r.id) && { going: said(r.id) }), ...(isRunning(data, r) && { running: true as const }) };
        });
      const inView = executions.find((e) => e.running) ?? executions[0];
      return {
        routineId: s.id,
        name: s.words,
        hue: routineHue(data, s.id),
        tags: tagsOf(data.routines[s.id].tags),
        ...givesAndAsks(data, s),
        ...(!s.items.length && { empty: true as const }),
        executions,
        ...(inView?.going && { going: inView.going }),
        ...(!tagsWritable(data.routines[s.id].tags) && { tagsLocked: true as const }),
      };
    })
    .sort(byName);
}

/** The rows under their letter headings, in order. */
export function routineSections(rows: readonly RoutineRow[]): { letter: string; rows: RoutineRow[] }[] {
  // Each heading once (P-97 audit F1): a letter met again joins its section.
  const out: { letter: string; rows: RoutineRow[] }[] = [];
  const at = new Map<string, { letter: string; rows: RoutineRow[] }>();
  for (const r of rows) {
    const letter = letterOf(r.name);
    const had = at.get(letter);
    if (had) had.rows.push(r);
    else {
      const s = { letter, rows: [r] };
      at.set(letter, s);
      out.push(s);
    }
  }
  return out;
}

/** Every tag on these rows, once (without case: the first spelling met), A–Z. */
export function allTags(rows: readonly RoutineRow[]): string[] {
  const seen = new Map<string, string>();
  for (const r of rows) for (const t of r.tags) if (!seen.has(tagKey(t))) seen.set(tagKey(t), t);
  return [...seen.values()].sort((a, b) => collator.compare(a, b) || (a < b ? -1 : a > b ? 1 : 0));
}

/** Find and the tags chosen: part of a name or of a tag (without case or accents; a leading "#" is a tag's), and every chosen tag. */
export function findRows(rows: readonly RoutineRow[], find: string, chosen: readonly string[]): RoutineRow[] {
  const q = fold(find.trim()).replace(/^#+/, '').trim();
  const must = chosen.map(tagKey);
  return rows.filter((r) => {
    const keys = r.tags.map(tagKey);
    if (!must.every((k) => keys.includes(k))) return false;
    return !q || fold(r.name).includes(q) || keys.some((k) => k.includes(q));
  });
}

/** No end: an "until I'm done" repeat at the routine's top level (a divider with no number). */
export function hasNoEnd(routine: Seq | Routine): boolean {
  const s = readRoutine({ ...emptyData(), routines: { [routine.id]: routine as Routine } }, routine.id);
  return !!s && s.repeatFrom !== undefined && s.repeat === undefined;
}

/** Home: the runs going, in home's order (when each was started), Ongoing (no end) and Finishing (an end). */
export function homeGroups(data: Data): { ongoing: Tile[]; finishing: Tile[] } {
  const ongoing: Tile[] = [];
  const finishing: Tile[] = [];
  for (const t of homeShown(data)) {
    const run = t.runId === undefined ? undefined : readRun(data, t.runId);
    if (!run) continue;
    const s = view(data, run, t.routineId);
    (s && hasNoEnd(s) ? ongoing : finishing).push(t);
  }
  return { ongoing, finishing };
}
