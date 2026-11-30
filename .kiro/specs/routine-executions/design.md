# Design Document

## Overview

Today the engine keys an open run by its routine: `start` in `src/domain/run.ts` resumes the one open run of a routine instead of making a new one (`const had = openRuns(data).find((r) => r.routineId === routineId); if (had) return { ...resume(data, had.id, env), runId: had.id };`), `homeTiles` in `src/domain/runView.ts` keeps one `Map<routineId, RunState>` for home, and removing a routine refuses with `has-run` the moment any run of it is open. This feature removes that one-run-per-routine assumption everywhere it is baked in, while keeping every other rule ("one thing runs at a time", a routine's steps are shared, Plan edits apply to every run) exactly as it is.

No new collection is introduced. A `Run` (soon called an Execution in the UI's data, kept as `Run`/`runs` in storage per Requirement 2's glossary note that "run" stays the stored and user-facing word) already carries its own `routineId`, frames, values, pause note, status and queue position. The only new stored field is an optional `label` on a run (Requirement 3), a single trimmed string capped at 60 characters. Everything else is a change to the *selection logic* that currently assumes "at most one open run per routine": `start`, `homeTiles`, `queueRuns`, `planView`, `searchStarts`, the My Routines menu, and the routine-removal guard.

The design's job is narrow: find every place that folds multiple runs of a routine down to one (a `Map` keyed by `routineId`, a `.find` by `routineId`, a refusal keyed by `routineId`), and change it to operate per-run, while leaving the single-running-run invariant (`currentRun`, `isRunning`, `runningElsewhere`) untouched — that invariant is about the *whole app*, not about a routine, and Requirement 10.3 keeps it explicitly.

## Architecture

The app is organized in layers that this feature does not restructure:

- **`src/domain/run.ts`** — the engine: `Verb` union, `runVerb`, `Result`. Pure functions over `Data`.
- **`src/domain/runView.ts`** — read-only views built on the engine (`Tile`, `homeTiles`, `homeQueue`, `planView`, `pausedView`, `runnerView`).
- **`src/domain/routines.ts`** — My Routines' `RoutineRow` view.
- **`src/domain/starts.ts`** — the Start prompt's `searchStarts`.
- **`src/store/useStore.ts`** — the Zustand store: gates verbs, wraps them in Undo (`act`), exposes `Did`.
- **`src/components/go/*.tsx`** — screens: `GoHome`, `MyRoutines`, `Plan`, `Runner`.

```mermaid
flowchart LR
  subgraph UI
    GoHome
    MyRoutines
    Plan
    Runner
  end
  subgraph Store
    useStore["useStore.ts (startRoutine, resumeRun, setRunLabel, ...)"]
  end
  subgraph Domain
    run["run.ts (Verb, runVerb, start, resettle)"]
    runView["runView.ts (homeTiles, homeQueue, planView, pausedView)"]
    routines["routines.ts (myRoutines)"]
    starts["starts.ts (searchStarts)"]
  end
  GoHome --> useStore
  MyRoutines --> useStore
  Plan --> useStore
  Runner --> useStore
  useStore --> run
  useStore --> runView
  runView --> run
  routines --> runView
  routines --> run
  starts --> runView
  starts --> run
```

The change touches every box in **Domain** and the `startRoutine`/new-verb surface of **Store**; the UI layer mostly keeps calling the same store functions with a `runId` it already has (a row, a tile), except where it currently has only a `routineId` and must be given a way to mean "a new one" versus "that one."

### Where today's one-run assumption lives

| Site | Current behavior | Change |
|---|---|---|
| `start()` in `run.ts` (~line 2564) | `openRuns(data).find((r) => r.routineId === routineId)` → resumes it instead of creating | Always creates a new run (Req 1.1), unless the *same* just-created run is still running (Req 1.5) or a *different* run is running (Req 1.6) |
| `push()` in `run.ts` (~line 1096, `goingRun`) | Refuses `queued` when a run of the routine is already going | Unaffected by this feature — queueing a one-off task stays about the routine having *a* run going; no requirement changes it. Left as is. |
| `homeTiles()` in `runView.ts` (~line 554) | `Map<Id, RunState>` keyed by `routineId`: one `Tile` per routine | One `Tile` per **Open_Execution** (keyed by `runId`); a routine with no open run keeps its own idle tile (Req 5.1, 6.1) |
| `queueRuns()` in `run.ts` (~line 1003) | `Map<Id, RunState>` keyed by `routineId`: collapses several open runs of one routine to one row | Every open run with a place is its own row (Req 5.1) |
| `planView()` in `runView.ts` (~line 1289, the `{ routineId }` branch) | Picks the one open run of the routine | Picks the Open_Execution of that routine touched last (Req 4.4) — same tie-break as `markedRun`, now explicit per-routine |
| `editRoutine` 'removeRoutine' in `run.ts` (~line 3317) | Refuses `has-run` when **any** run of the routine is open | Unchanged in kind, but now must report **how many** (Req 7.5) |
| `myRoutines()` in `routines.ts` (~line 65) | `Map<Id, Id>` keyed by `routineId`: one run per routine row | My Routines keeps one row per **routine** (Requirement 8's "a routine" scope, Req 10.2) but now must offer **every** Open_Execution in its menu (Req 6.2), not just the one the `Map` kept |
| `searchStarts()` in `starts.ts` | One tile per routine (from `homeTiles`), so one `resume` row per routine | One `resume` row per Open_Execution (Req 6.3), one `start` row per routine regardless of its open runs (Req 6.4) |
| `startRoutine` in `useStore.ts` (~line 748) | Treats Start as Resume whenever a run of the routine is open | Becomes "start a new Execution" (Req 1); a new verb/store action resumes a *chosen* run (Req 4.1) |

## Components and Interfaces

### Data model (`src/domain/types.ts`)

```ts
export interface Run {
  id: Id;
  routineId: Id;
  parentRunId?: Id;
  startedAt: string;
  endedAt?: string;
  waitingSince?: string;
  /** Execution_Label (Req 3): 1–60 trimmed characters the person gave this run to tell it apart
   *  from other open runs of the same routine. Absent when none was given (Req 9.3: no field is
   *  written for "no label", so data format version 2 gains no new required field). */
  label?: string;
  [field: string]: unknown;
}
```

No version bump: `label` is optional, read the same defensive way every other optional run field is read (`text(r.label) && r.label.trim()`), so a build before this feature reads a labelled run's other fields unchanged, and an older build reads a labelled run with the label simply unread (kept, never stripped, since whole records round-trip through `patched`/spread). Satisfies Req 9.1–9.3.

### Engine (`src/domain/run.ts`)

**`start` becomes "start a new execution":**

```ts
function start(data: Data, routineId: Id, env: Env): Result {
  const s = readRoutine(data, routineId);
  if (!s || s.removedAt) return refuse(data, 'gone');
  const first = s.items[0];
  if (!first) return refuse(data, 'empty');
  // Req 1.5: the Start that made the run still running for THIS routine answers with it again
  // (so a second tap, or a race, never makes two runs for one press).
  const made = lastStartedOf(data, routineId, env);
  if (made && isRunning(data, made)) return done(data, { runId: made.id });
  const busy = runningElsewhere(data);
  if (busy) return refuse(data, 'running', { running: busy });
  const run: Run = {
    id: env.id(),
    routineId,
    startedAt: env.now,
    ...(isWait(first) && { waitingSince: env.now }),
    frames: [{ seq: routineId, at: first.id, round: 1 }],
    changes: [],
    touchedAt: env.now,
  };
  return done(setStatus(putRun(data, run), run.id, 'running'), { runId: run.id });
}
```

`lastStartedOf` is new and narrow: it exists only to satisfy Req 1.5 ("a Start press while the Execution the *previous* Start press of the same Routine created is running answers with that Execution"). It is **not** "any open run of the routine" (that would reintroduce one-run-per-routine) — it is the run this *very verb* would otherwise duplicate. Candidate implementation: the single most-recently-started open run of the routine that is currently running (at most one run anywhere is running, so this is at most one candidate):

```ts
const lastStartedOf = (data: Data, routineId: Id, _env: Env): RunState | undefined => {
  const cur = currentRun(data);
  return cur && cur.routineId === routineId && isRunning(data, cur) ? cur : undefined;
};
```

This reuses `currentRun`/`isRunning`, already proven by the fuzz suite to be unique, so Req 1.5 falls out of the existing "one thing runs at a time" invariant rather than new state. Req 1.6 reuses the existing `runningElsewhere` helper unchanged — it already names the running run regardless of its routine.

Req 1.2 (every other open run is untouched) holds for free: `start` only ever calls `putRun` with a brand-new `id`, never touching another run's record.

Req 2.5 (a routine run as a nested step stays nested) is unaffected: nested runs are modeled as frames inside the parent run's own `RunState`, never as a separate `Run` record — this design does not change that.

**`removeRoutine` reports a count (Req 7.4, 7.5):**

```ts
if (openRuns(data).some((r) => r.routineId === routineId))
  return refuse(data, 'has-run', { openCount: openRuns(data).filter((r) => r.routineId === routineId).length });
```

`Result` gains an optional `openCount?: number`; `Did` in `useStore.ts` threads it through the same way `names` and `running` already are, so the confirm/notice layer can say "3 open executions of this routine remain."

**No change to `resume`, `pause`, `plan`, `done`, `next`, `jump`, `back`, `restart`, `requeue`** — every one of these already takes a `runId` and already operates on exactly that run's record (Req 2.3, Req 10.1). They are the reason this feature is mostly a *selection* change, not an engine rewrite.

**New verb: `setLabel`** (Req 3.1–3.4):

```ts
| { kind: 'setLabel'; runId: Id; label: string }
```

```ts
function setLabel(data: Data, runId: Id, typed: string, env: Env): Result {
  const l = load(data, runId);
  if (typeof l === 'string') return refuse(data, l);
  const label = tidy(typed).slice(0, 60) || undefined; // Req 3.3, 3.4
  if (label === l.raw.label) return done(data);
  return done(putRun(data, patched(l.raw, { touchedAt: env.now, label })));
}
```

`tidy` already collapses whitespace and trims (used elsewhere for routine names); slicing to 60 after tidying satisfies Req 3.4 without truncating mid-multibyte-character in the common case consistent with other length caps in the codebase (`MAX_VALUE`, `MAX_CHUNK`). This is a plain write with Undo (Req 3.2) via the existing `act()` wrapper in the store — no special-casing needed since `setLabel` is a normal `Verb`.

### Views (`src/domain/runView.ts`)

**`Tile` gains `label?: string`** read straight from the run (Req 3.1, 3.5, 3.6).

**`homeTiles` keyed by run, not routine:**

```ts
export function homeTiles(data: Data): Tile[] {
  const current = markedRun(data);
  const open = openRuns(data);
  const routineRows = Object.keys(data.routines)
    .map((id) => readRoutine(data, id))
    .filter((s): s is Seq => !!s && s.home && !s.removedAt)
    .sort(firstMade);
  // Every Open_Execution is a tile (Req 5.1); a routine with none, and that is on home, keeps one idle tile (Req 6.1, 5.5).
  const byRoutine = new Map<Id, RunState[]>();
  for (const r of [...open].sort(lastTouched).reverse()) byRoutine.set(r.routineId, [...(byRoutine.get(r.routineId) ?? []), r]);
  const seen = new Set<Id>();
  const tiles: Tile[] = [];
  for (const s of routineRows) {
    seen.add(s.id);
    const runs = byRoutine.get(s.id) ?? [];
    tiles.push(...(runs.length ? runs.map((r) => tileOf(data, s, r, current)) : [tileOf(data, s, undefined, current)]));
  }
  // A removed routine is a tile only while it has an open run (existing rule, now per-run).
  for (const [routineId, runs] of byRoutine) {
    if (seen.has(routineId)) continue;
    const s = readRoutine(data, routineId);
    if (s) tiles.push(...runs.map((r) => tileOf(data, s, r, current)));
  }
  return tiles;
}
```

`tileOf` already takes a single optional `RunState`; this just calls it once per run instead of once per routine. `homeShown`'s queue-ranking and `homeQueue`'s row-building already operate on `Tile[]` without assuming one per routine, so they need no change beyond `Tile.row` already being `run.id`-based in `homeQueue` (it already is, via `queueRows`) — confirming Req 5.2 ("identify each row by the id of its Execution, not its Routine") is close to true today and only needs the `homeTiles` fan-out above to be fully true.

**`queueRuns` keyed by run:**

```ts
export function queueRuns(data: Data): RunState[] {
  return [...openRuns(data)].filter((r) => !!readRoutine(data, r.routineId) && !!place(data, r)).sort(byQueue);
}
```

Dropping the `Map<routineId, RunState>` collapse is the entire change (Req 5.1, 5.3, 5.6). `byQueue`/`queueKey` already operate per-run.

**`planView`'s routine branch picks the Open_Execution touched last:**

```ts
const run = 'runId' in of
  ? readRun(data, of.runId)
  : [...openRuns(data)].filter((r) => r.routineId === of.routineId && !!place(data, r)).sort(lastTouched)[0];
```

This is Requirement 4.4 made explicit; the code is unchanged from today (it already does exactly this) — the design simply keeps it, since "Plan for a Routine" is one of the two places (Req 10.2) that is allowed to select by `routineId`.

### My Routines (`src/domain/routines.ts`)

`RoutineRow` keeps exactly one row per routine (Requirement 8's framing: Plan and removal act on the routine). It gains the open runs, not just one:

```ts
export interface RoutineRow {
  // ...unchanged fields...
  /** Req 6.2: every Open_Execution of this routine, oldest first, each resumable on its own. */
  executions: { runId: Id; label?: string; startedAt: string; going?: string; running?: boolean }[];
  /** Convenience: executions.length > 0. Replaces the old single-run shortcut `runId`/`running`. */
}
```

`myRoutines()` replaces its `Map<routineId, Id>` with a `Map<routineId, RunState[]>`, computing `executions` from every open run instead of the one the old `Map` happened to keep (which, incidentally, fixes a latent bug today: two open runs of a routine meant the other's state was simply invisible to My Routines). The `···` menu in `MyRoutines.tsx` changes from a single "Start/Resume" item to: no Open_Execution → "Start" (Req 6.1); one or more → a "Resume" item per execution, each named by its label or start time, plus "Start new" (Req 6.2).

### Start prompt (`src/domain/starts.ts`)

`searchStarts` currently derives its `tile` rows from `homeTiles`, one per routine. Once `homeTiles` is per-execution (above), `searchStarts` needs no structural change — it already iterates `tiles` and pushes one `StartRow` per tile it matches. The only required change is Req 6.4: a routine must get a `start` row regardless of whether it already has open executions, which today it does not get if it's already "on home" (its tile absorbs it). Fix: always consider every named routine for a `start` row, independent of its tiles:

```ts
// After the existing tile rows (each Open_Execution, kind: 'tile', action: 'resume' or 'start' for an idle tile):
for (const s of allNamedRoutines) {
  if (startsWithWords(s.words, typed)) rows.push({ kind: 'routine', words: s.words, action: 'start', routineId: s.id });
}
```

today's `onHome` exclusion set (built from `tiles.map(t => t.routineId)`) is removed for the `start` row specifically, while the existing distinct-name dedupe (`taken`) still prevents a routine that is already a tile, with an idle tile already offering `start`, from showing twice — only a routine whose only tiles are `resume` rows (i.e. it has open executions) needs this new unconditional `start` row.

### Store (`src/store/useStore.ts`)

- **`startRoutine(routineId, keepUndo?)`**: drop its "treat as Resume" branch; it always issues `{ kind: 'start', routineId }`. The second-tap shortcut (Req 1.5) moves into the engine's `start()` as shown above, so the store function is simpler than it is today.
- **New: `resumeExecution` is just the existing `resumeRun(runId, keepUndo?, into?)`** — no change needed; it already takes a `runId`. UI call sites that used to rely on `startRoutine` resuming now call `resumeRun` with the specific execution's id (Req 4.1).
- **New: `setRunLabel(runId, text)`**: thin wrapper over `act({ kind: 'setLabel', runId, label: text }, 'set')`, mirroring `setPauseReason`'s shape.
- **`Did` gains `openCount?: number`** passed through from `Result.openCount` for the `has-run` refusal (Req 7.5).
- `editRoutine` 'removeRoutine' confirm dialog in `MyRoutines.tsx` reads `did.reason === 'has-run'` and now also `did.openCount` to word the message ("3 open executions of this routine remain").

### UI touch points

- **`GoHome.tsx`**: `keyOf(t)` already prefers `t.row` (run-based) over `t.routineId`; once `homeTiles` emits one tile per execution, home's queue naturally shows every execution as its own row (Req 5.1) with no further change to `GoHome`. The press handler `t.action === 'resume' && t.runId ? resumeRun(...) : startRoutine(t.routineId)` is unchanged — `startRoutine` on an idle tile still starts a fresh execution, and now does so correctly even if other tiles of the same routine are mid-run, satisfying Req 5.5.
- **`MyRoutines.tsx`**: the row menu (`Menu`/`MenuItem` around line 218–240) replaces its single Start/Resume item with the list described above; `Row` gains a second line listing execution count/labels when `executions.length > 1` (Req 3.5's "on each row... show the Execution_Label if present").
- **`Runner.tsx`** (not yet inspected in depth, but it reads `runnerView(data, runId).name`): add the Execution_Label (or start time, Req 3.6) beside the routine's name, sourced from `RunnerView`, which gains `label?: string` and `startedAt: string` passthrough from the run.
- **Accessibility (Req 3.7)**: wherever a tile/row is given an `accessibilityLabel`, include routine name, label if present, and current step — this is a labeling change in the existing `tileLine`/`a11y.ts` helpers, not a new code path.
- **`docs/DESIGN.md`** is updated (Req 10.5) to state a routine may have several Open_Executions and to describe the Execution_Label, Home_Queue rows, and My_Routines menu as specified in Requirements 3, 5, and 6.

### Backup / import (Req 9.4–9.6)

`label` is just another optional string field on a `Run` record. `migrate.ts`'s `runs()` validator (the `isRecord(r) && typeof r.routineId === 'string' ...` check around line 81) already passes unknown extra fields through unexamined (every other optional field — `reason`, `queue`, `queued` — works this way); `label` needs one addition to that validator: if present, it must be a string, otherwise the whole run is "malformed" exactly as an invalid `startedAt` is today. `backup.ts`/`diff.ts`/`importPlan.ts` operate generically over `Record<Id, Run>` and need no run-shape-specific change — two or more open runs of one routine are just two more entries in `data.runs`, already handled by `COLLECTIONS`-driven, per-record diffing (Req 9.6).

## Data Models

```ts
// src/domain/types.ts — the only stored shape change
interface Run {
  id: Id;
  routineId: Id;
  parentRunId?: Id;
  startedAt: string;
  endedAt?: string;
  waitingSince?: string;
  label?: string;        // NEW — Execution_Label, Req 3
  [field: string]: unknown;
}
```

```ts
// src/domain/run.ts — new verb
type Verb =
  | /* ...existing... */
  | { kind: 'setLabel'; runId: Id; label: string };

interface Result {
  ok: boolean;
  data: Data;
  // ...existing fields...
  openCount?: number;   // NEW — Req 7.5, only set with reason 'has-run'
}
```

```ts
// src/domain/runView.ts — Tile and RunnerView gain the label
interface Tile {
  // ...existing fields...
  label?: string;        // NEW — Req 3.1, 3.5
}
interface RunnerView {
  // ...existing fields...
  label?: string;        // NEW — Req 3.6
}
```

```ts
// src/domain/routines.ts — RoutineRow gains every open execution
interface RoutineRow {
  // ...existing fields except the old single runId/running shortcut...
  executions: { runId: Id; label?: string; startedAt: string; running?: boolean; going?: string }[];
}
```

No change to `Data`, `COLLECTIONS`, or `DATA_VERSION`. The relationship already modeled — one `Routine`, many `Run`s with that `routineId` — is exactly what this feature exercises; nothing about the shape of that relationship changes, only which code paths are allowed to collapse it to one.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Starting never disturbs other open executions

For all data states and any routine with at least one step, starting a new Execution of that routine leaves every other Open_Execution's frames, values, pause note, queue position, status and label byte-for-byte equal to their values before the start.

**Validates: Requirements 1.2, 2.1, 2.2, 2.3, 10.4**

### Property 2: Starting always creates, unless refused or already running

For all routines with at least one step that is not removed, and for all data states where no different Execution is currently running, asking to start a new Execution creates a brand-new Open_Execution at that routine's first step with no values — except when the Execution the immediately preceding Start of that same routine made is still the one running, in which case no further Execution is created and that same Execution is returned.

**Validates: Requirements 1.1, 1.5, 2.4**

### Property 3: Start is refused exactly for empty, gone, or running-elsewhere routines

For all routines and all data states: starting is refused with `empty` if and only if the routine has no steps; refused with `gone` if and only if the routine is removed; and, when neither holds, refused with `running` (naming the running Execution) if and only if a different Execution is currently running — in every refusal case no Execution is created and the data is unchanged.

**Validates: Requirements 1.3, 1.4, 1.6**

### Property 4: Single-execution verbs touch only their own execution

For all sequences of Next, Done, Step in, Step out, Jump to, Back, Pause, Start over, and label changes applied to one Open_Execution among several open executions of the same routine, the stored record of every other execution is unchanged after the verb.

**Validates: Requirements 2.3, 10.4**

### Property 5: Resuming makes exactly the chosen execution the running one

For all sets of open executions of one or more routines with no execution currently running, resuming a chosen Open_Execution makes it the running one at the place it was left, and leaves every other Open_Execution's status and place unchanged; if a different Execution is already running, resuming any other Execution is refused with `running`, naming the one running, and nothing changes.

**Validates: Requirements 4.1, 4.2**

### Property 6: Execution_Label is stored trimmed and capped, or not at all

For all strings given as an Execution_Label, storing it results in: no label field when the string is empty after trimming; otherwise the first 60 characters of the trimmed, whitespace-collapsed string; and this value is the one shown on the execution's rows, tiles and accessibility name.

**Validates: Requirements 3.1, 3.3, 3.4, 3.7**

### Property 7: Home's queue has one row per open execution, identified by execution

For all data states, the number of rows the Home_Queue shows for open executions equals the number of Open_Executions with a readable place, including two or more rows for the same routine when it has two or more; each row is identified by its execution's id, and moving one row changes only that execution's queue position.

**Validates: Requirements 5.1, 5.2, 5.3, 5.6**

### Property 8: Ending one execution leaves sibling executions and the routine alone

For all routines with two or more Open_Executions, ending any one of them (by Done at the top, by the person, or by removing its last step) removes only that execution's row from the Home_Queue and leaves the routine and every other Open_Execution of it open and unchanged.

**Validates: Requirements 5.4, 7.1, 7.2**

### Property 9: Routine removal is refused while any execution is open, with an accurate count

For all routines with one or more Open_Executions, asking to remove the routine is refused with `has-run`, the routine and every one of its Open_Executions are left unchanged, and the refusal reports a count equal to the number of currently open executions of that routine.

**Validates: Requirements 7.4, 7.5**

### Property 10: A routine edit reaches every open execution in one write

For all routines with two or more Open_Executions and any Plan edit that renames a name a step gives, adds an item to a kept list, or removes the step an execution rests on: after the edit, every Open_Execution of that routine reads the edited routine, every occurrence of the renamed name in every execution's values is renamed in the same write, and any execution that had been resting on a removed step now rests on the nearest surviving step by the single-execution relocation rule.

**Validates: Requirements 8.1, 8.2, 8.3, 8.4**

### Property 11: Backup round-trips every open execution of a routine

For all data containing any number of Open_Executions of one routine, exporting a backup, importing it, and exporting again produces an equivalent backup — the same set of execution ids, labels, places and values survive both the round trip and, for a backup holding two or more open executions of one routine, an import that must bring in every one of them.

**Validates: Requirements 9.4, 9.5, 9.6**

### Property 12: At most one execution runs, whoever acts on which one

For all sequences of Start, Pause, Resume, Next and End applied to any mix of Open_Executions of one or several routines, at most one Open_Execution is ever running at a time, and applying any one of these verbs to a chosen execution never changes the stored record of any other execution.

**Validates: Requirements 10.3, 10.4**

## Error Handling

Every new or changed failure path returns the existing `Result`/`Did` shape (`{ ok: false, reason, ... }`), never throws, and — per the engine's existing convention (`refuse`) — returns the *same* `data` object so callers can detect "nothing changed" by reference equality:

| Condition | Reason | Extra data | Requirement |
|---|---|---|---|
| Start a routine with no steps | `empty` | — | 1.3 |
| Start a removed routine | `gone` | — | 1.4 |
| Start while a different execution runs | `running` | `{ running: { runId, name } }` | 1.6 |
| Resume while a different execution runs | `running` | `{ running: { runId, name } }` | 4.2 |
| Remove a routine with open executions | `has-run` | `{ openCount: number }` | 7.4, 7.5 |
| Any verb on a run id that does not exist or is ended | `gone` / `ended` (existing `load()` refusals) | — | unchanged, still per-execution |
| A label longer than 60 chars after trimming | — (not an error) | stored truncated to 60 | 3.4 |
| A label of only whitespace | — (not an error) | stored as no label | 3.3 |

No new user-facing error copy is introduced beyond the `has-run` count, which plugs into the existing `Confirm`/notice components in `MyRoutines.tsx` the same way `names` already does for other refusals.

## Testing Strategy

**Property-based tests** (the engine is a pure, deterministic state machine over `Data`/`Verb`, and the codebase already has a seeded random-walk fuzz test (`src/domain/run.fuzz.test.ts`) exercising exactly this kind of invariant — extending it is the natural fit, using the same hand-rolled seeded generator rather than introducing a new PBT library, to stay consistent with existing conventions):

- Extend `run.fuzz.test.ts`'s random walk to include: starting a routine that already has one or more open executions (covers Properties 1–3), picking a random one of several open executions of a routine for Pause/Resume/Next/Done/label changes (Property 4, 12), and a Plan edit applied while two or more executions of the routine are open (Property 10). The existing `invariants()` function already asserts "at most one running"; extend it to assert, after every step, that every *other* open run's JSON-serialized record is unchanged from before the step (Property 1, 4, 12) — this is a direct strengthening of the file's existing `saved()`/before-after comparison pattern.
- One new seeded property test for `homeTiles`/`queueRuns` (Property 7): generate a random `Data` with a random number of routines, each with 0–3 open executions, and assert the resulting tile/row count equals the total open-execution count, and every row's identifying key is a distinct run id.
- One new seeded property test for the label (Property 6): generate random strings (including empty, all-whitespace, and longer than 60 chars, with mixed internal whitespace) and assert the stored result matches the trim/collapse/cap rule, run via `runVerb({ kind: 'setLabel', ... })`.
- One property test for backup round-trip with multiple open executions per routine (Property 11), extending the existing backup/import round-trip tests (`runImport.test.ts`, `import.test.ts`) with routines seeded to have 2–4 open executions.
- Each property test runs a minimum of 100 iterations (the fuzz test's existing walk length already exceeds this per run; new standalone property tests use an explicit loop of ≥100 random cases with the same seeded generator already in the file, since no fast-check/jsverify dependency exists in `package.json` today and this feature does not need to introduce one).
- Tag format in code comments: `// Feature: routine-executions, Property N: <property statement>` next to each test body, consistent with the file's existing descriptive-comment style.

**Unit tests** (specific examples, edge cases, and UI/integration points — vitest, matching existing `*.test.ts` files):

- `start()`: starting twice in a row from a routine with an idle tile produces two distinct run ids (`run.test.ts`).
- `removeRoutine` with exactly one open execution reports `openCount: 1`; with three, reports `3` (`run.test.ts`).
- `homeTiles`/`homeQueue`: a routine with two open executions, one paused and one waiting, produces two rows with distinct `row` keys and correct `state` (`runView.test.ts`).
- `searchStarts`: typing a routine's name with two open executions returns two `resume` rows (one per execution) and exactly one `start` row for that routine (`starts.test.ts`, new).
- `myRoutines`/My Routines menu: a routine with zero, one, and two-or-more open executions renders "Start", "Resume" + "Start new" is not required by zero/one... — exactly: zero → "Start" only; one-or-more → one "Resume" item per execution plus "Start new" (component or `routines.test.ts`).
- `setLabel`/`RunNotice`: setting a label leaves an Undo entry that restores the previous label (or its absence) exactly (`run.test.ts`, mirroring `setPauseReason`'s existing test).
- Migration/backward-compatibility: a `Run` record from before this feature (no `label` field) reads with `label` absent, not `undefined`-but-present, and round-trips through `putRun`/`patched` unchanged (`migrate.ts` / `collections.test.ts`).
- Accessibility: a tile/row's `accessibilityLabel` for an execution with a label, one without a label, and one mid-step all read as specified in Req 3.7 (component test alongside existing `a11y.ts` coverage).

Property tests cover the universal "for all routines/executions/sequences" claims; unit tests cover the concrete UI wiring (menu items, row counts, accessibility strings) and the specific boundary values (exactly-60-char label, exactly-one vs exactly-two open executions) that are easier to pin down as examples than as generated cases.
