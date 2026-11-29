# Implementation Plan: Routine Executions

## Overview

Remove the one-open-run-per-routine assumption. The work is a change to selection logic in TypeScript: `start`, `homeTiles`, `queueRuns`, `myRoutines`, `searchStarts` and the remove-routine guard now work per run. The only stored change is an optional `label` on a `Run`. Order: data model, engine, views, store, UI, backup checks, docs. The "one thing runs at a time" invariant is unchanged. Property tests extend the existing seeded fuzz suite (`src/domain/run.fuzz.test.ts`) and add seeded loops of at least 100 cases. No new PBT library is added.

## Tasks

- [x] 1. Data model and storage validation
  - [x] 1.1 Add `label` to `Run` and validate it on load
    - Add optional `label?: string` to `Run` in `src/domain/types.ts`. No change to `DATA_VERSION` or `COLLECTIONS`.
    - In `src/domain/migrate.ts` `runs()` validator, treat a present non-string `label` as a malformed run. Leave an absent `label` untouched.
    - Write no `label` field for "no label".
    - _Requirements: 9.1, 9.2, 9.3_

  - [x]* 1.2 Write unit tests for backward compatibility
    - A pre-feature `Run` with no `label` reads with `label` absent and round-trips through `putRun`/`patched` unchanged.
    - A non-string `label` is rejected as malformed.
    - _Requirements: 9.1, 9.2, 9.3_

- [x] 2. Engine changes in `src/domain/run.ts`
  - [x] 2.1 Make `start` always create a new execution
    - Replace the "resume the open run of this routine" branch.
    - Add `lastStartedOf`, built on `currentRun`/`isRunning`, so a repeated Start while the run it created is running returns that run (Req 1.5).
    - Keep `empty`, `gone` and `running` refusals. Refusals return the same `data` reference.
    - Never touch other runs' records.
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.4, 2.5_

  - [x] 2.2 Add the `setLabel` verb
    - Add `{ kind: 'setLabel'; runId: Id; label: string }` to `Verb` and handle it in `runVerb`.
    - Use `tidy(typed).slice(0, 60) || undefined`. Return `done(data)` unchanged when the label is the same.
    - Write only the target run via `putRun`/`patched`.
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [x] 2.3 Make queue and removal per-run
    - `queueRuns`: drop the `Map<routineId, RunState>` collapse so every open run with a place is its own row.
    - `removeRoutine`: add `openCount?: number` to `Result` and return it with the `has-run` refusal.
    - _Requirements: 5.1, 5.3, 5.6, 7.1, 7.2, 7.4, 7.5_

  - [x]* 2.4 Write property tests for start, isolation, resume and the single-running invariant
    - Extend `src/domain/run.fuzz.test.ts`: random walks that start routines with open runs, and pick one of several open runs of a routine for Pause/Resume/Next/Done/Back/Jump/label.
    - Strengthen `invariants()`: after each step, every other open run's serialized record is unchanged.
    - **Property 1: Starting never disturbs other open executions**
    - **Property 2: Starting always creates, unless refused or already running**
    - **Property 3: Start is refused exactly for empty, gone, or running-elsewhere routines**
    - **Property 4: Single-execution verbs touch only their own execution**
    - **Property 5: Resuming makes exactly the chosen execution the running one**
    - **Property 12: At most one execution runs, whoever acts on which one**
    - **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 4.1, 4.2, 10.3, 10.4**

  - [x]* 2.5 Write property test and unit tests for labels and removal
    - In `src/domain/run.test.ts`, run at least 100 seeded random strings (empty, whitespace-only, over 60 characters, mixed internal whitespace) through `setLabel`.
    - Assert the stored value matches the trim, collapse and cap rule.
    - Unit tests: Undo restores the previous label or its absence; an exactly-60-character label is kept whole; removal with 1 and with 3 open runs reports `openCount` 1 and 3; two Starts in a row from an idle state give two distinct run ids.
    - **Property 6: Execution_Label is stored trimmed and capped, or not at all**
    - **Property 9: Routine removal is refused while any execution is open, with an accurate count**
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 7.4, 7.5**

  - [x]* 2.6 Write property test for routine edits across executions
    - Seeded property test in `src/domain/run.fuzz.test.ts`: with two or more open runs of a routine, a Plan edit (rename a given name, add to a kept list, remove the step a run rests on) reaches every run in one write.
    - Renamed names appear in every run's values. A run on a removed step moves to the nearest surviving step by the existing relocation rule.
    - **Property 10: A routine edit reaches every open execution in one write**
    - **Validates: Requirements 8.1, 8.2, 8.3, 8.4**

- [x] 3. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Views in `src/domain/`
  - [x] 4.1 Make `runView.ts` per-run and carry the label
    - Add `label?: string` to `Tile` and `RunnerView`. For `RunnerView`, also pass through `startedAt`.
    - `homeTiles`: emit one tile per open run, grouped by routine, newest touched first. A routine on home with no open run keeps one idle tile. A removed routine shows tiles only while it has open runs.
    - `planView` routine branch: keep selecting the open run touched last, with an explicit per-routine filter.
    - _Requirements: 3.1, 3.5, 3.6, 4.3, 4.4, 5.1, 5.2, 5.5, 5.6_

  - [x] 4.2 Offer every open execution in `routines.ts`
    - Replace the `Map<routineId, Id>` with `Map<routineId, RunState[]>`.
    - Add `executions: { runId; label?; startedAt; going?; running? }[]` to `RoutineRow`, oldest first, and remove the single `runId`/`running` shortcut. Keep one row per routine.
    - _Requirements: 6.1, 6.2, 3.1_

  - [x] 4.3 Update `searchStarts` in `starts.ts`
    - One `resume` row per matching open execution (matching routine name, label, step or pause note).
    - Always give each matching named routine a `start` row, without duplicating an idle tile's `start`.
    - Return takes the first Home_Queue row when nothing is typed (keep existing behavior).
    - _Requirements: 6.3, 6.4, 6.5_

  - [x]* 4.4 Write tests for views
    - Property test (seeded, at least 100 cases): random routines with 0 to 3 open runs each give a tile and queue row count equal to the open run count, with distinct run-id keys.
    - Property test: ending one of two or more runs removes only its row and leaves the routine and the others unchanged.
    - Unit tests: `runView.test.ts` for two runs (one paused, one waiting); `starts.test.ts` for two `resume` rows and exactly one `start` row; `routines.test.ts` for 0, 1 and 2 or more executions.
    - **Property 7: Home's queue has one row per open execution, identified by execution**
    - **Property 8: Ending one execution leaves sibling executions and the routine alone**
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.6, 6.1, 6.2, 6.3, 6.4, 7.1, 7.2**

- [x] 5. Store in `src/store/useStore.ts`
  - [x] 5.1 Update store actions
    - `startRoutine`: remove the "treat as Resume" branch and always issue `{ kind: 'start', routineId }`.
    - Add `setRunLabel(runId, text)` as a thin `act({ kind: 'setLabel', runId, label: text }, 'set')` wrapper, mirroring `setPauseReason`.
    - Add `openCount?` to `Did` and thread it from `Result`.
    - Keep `resumeRun(runId, ...)` as the way to resume a chosen run.
    - _Requirements: 1.1, 1.5, 3.2, 4.1, 7.5, 10.1, 10.2_

  - [x]* 5.2 Write store tests
    - `startRoutine` with an open run makes a second run.
    - `setRunLabel` leaves an Undo entry.
    - `Did.openCount` is set on a `has-run` refusal.
    - _Requirements: 1.1, 3.2, 7.5_

- [x] 6. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. UI wiring in `src/components/go/`
  - [x] 7.1 Update `GoHome.tsx` and the accessibility helpers
    - Confirm `keyOf` uses `t.row`, so each execution is its own row. Idle tiles call `startRoutine`; resume tiles call `resumeRun`.
    - Show the label, current step and start time on rows of routines with 2 or more open runs.
    - `tileLine`/`a11y.ts`: accessibility name is routine name, label if present, and current step.
    - Add a label edit entry point calling `setRunLabel`.
    - _Requirements: 3.1, 3.5, 3.7, 4.5, 5.1, 5.2, 5.3, 5.5_

  - [x] 7.2 Update `MyRoutines.tsx`
    - Row menu: no open run gives Start only. One or more gives one Resume item per execution (named by label or start time) plus "Start new".
    - Show the execution count and labels on rows with more than one.
    - The `has-run` removal notice uses `did.openCount` to say how many open runs remain.
    - Ending a paused execution asks first, naming the routine and label.
    - _Requirements: 3.5, 6.1, 6.2, 7.3, 7.4, 7.5_

  - [x] 7.3 Update `Runner.tsx` and the Plan "Resume at" flow
    - Show the label, or the start time when none is set, beside the routine name while the routine has 2 or more open runs.
    - Plan opened from a run shows that run's place, and "Resume at" resumes that run.
    - Leaving through Home or Back keeps the run open at its step.
    - _Requirements: 3.6, 4.3, 4.5_

  - [x]* 7.4 Write component and accessibility tests
    - Menu items for 0, 1 and 2 or more executions.
    - Accessibility names with a label, without one, and mid-step.
    - Runner label and start-time fallback.
    - _Requirements: 3.5, 3.6, 3.7, 6.1, 6.2_

- [x] 8. Backup and import
  - [x]* 8.1 Write property test for backup round trip with many executions
    - Extend `runImport.test.ts` / `import.test.ts`: routines seeded with 2 to 4 open runs, some labelled. Export, import, export again gives an equivalent backup.
    - Import brings in every open run with the same ids, labels, places and values.
    - **Property 11: Backup round-trips every open execution of a routine**
    - **Validates: Requirements 9.4, 9.5, 9.6**

- [x] 9. Documentation
  - [x] 9.1 Update `docs/DESIGN.md`
    - State that a routine may have several open executions.
    - Describe the Execution_Label, Home_Queue rows (one per execution) and the My Routines menu (Resume per execution plus Start new).
    - _Requirements: 10.5_

- [x] 10. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP.
- Each task references requirements for traceability.
- Property tests validate the universal properties in design.md. Unit tests cover specific examples and boundaries.
- `push()` and its `goingRun` check are deliberately left unchanged (see design).

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "2.1"] },
    { "id": 2, "tasks": ["2.2"] },
    { "id": 3, "tasks": ["2.3"] },
    { "id": 4, "tasks": ["2.4", "2.5"] },
    { "id": 5, "tasks": ["2.6"] },
    { "id": 6, "tasks": ["3"] },
    { "id": 7, "tasks": ["4.1", "4.2"] },
    { "id": 8, "tasks": ["4.3"] },
    { "id": 9, "tasks": ["4.4", "5.1"] },
    { "id": 10, "tasks": ["5.2"] },
    { "id": 11, "tasks": ["6"] },
    { "id": 12, "tasks": ["7.1", "7.2", "7.3"] },
    { "id": 13, "tasks": ["7.4", "8.1", "9.1"] },
    { "id": 14, "tasks": ["10"] }
  ]
}
```
