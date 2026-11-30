# B-20 — Executions kept apart from routines; an optional outcome
**Status:** go (smaller version, owner 2026-11-28); slice 1 built 2026-11-29 · **Decision:** D-## (to be added to ROADMAP) · **Theme:** Written by running, Trust · **Date:** 2026-11-28

## The problem, in the owner's terms
A routine says how to do something. A run is one time of doing it, with its own inputs and what it
gave. Today the two are not separated: a run keeps only the values standing at the end and a place
that points at steps by id, so changing the routine afterwards changes what an old run means.
Owner, this session: "there is no delineation between contexts or runs, executions and routines, and
that needs to be improved"; "if a routine called a routine, the entire runtime is captured rather than
the specific executions of any particular routine." The aim stays context: "just continue where you
left off" and know what and why.
Owner's rule for this version: "We can go with a simpler version. I just want to be able to separate
executions and the workflow definitions or routine definitions." Outcomes are "just a way of gathering
context", optional, to show what a routine is for.
Evidence is thin on how much history the owner will use. The owner notices friction in a single run,
so slices are small and each is judged by one run.

## Evidence
- Owner notes: this session (2026-11-28), quoted above. STRATEGY.md "Written by running" names
  "Looking back showing how a routine read earlier against now" as later work.
- Discovery: Temporal separates a Workflow Definition from a Workflow Execution with its own Event
  History, and a child workflow is its own execution (docs.temporal.io/workflow-execution, verified).
  Process Street, GitHub Actions and Airflow make the same split (from memory, not checked today).
  Runbook automation adds audit trails (Wikipedia "Runbook", verified). These are team tools; they
  support the data model, not the need for a person to read their history.
- The app today (read in `src/domain/types.ts`, `run.ts` around `end`, and DESIGN.md):
  - An ended run is kept (`endedAt`, `endedBy`) with its frames and values.
  - Values are the ones standing at the end. A for each round clears what was given inside it; a call
    hands back only what it gives.
  - `Routine` has no revision. A name is one routine; to vary, Copy (P-98).
  - Looking back is designed ("a set, not a log: one line per ended run") and not built.
  - Calls are frames inside one run, so a run already spans called routines.

## Proposed experience
1. **Run.** Nothing new on the way through, apart from the optional outcome line (slice 3).
2. **Looking back.** On a routine (its tile or its My routines row), a list of its ended runs, newest
   first: date, label, how it ended, and the inputs it was given in words. One tap opens that run's
   record.
3. **A run's record.** The steps as that run read them, with called routines nested in place, the
   values given and where, pause notes, and what came of it. It is read-only, with no counts and no
   totals.
4. **Empty.** A routine never run says nothing. No explanatory text (DESIGN.md).

## Fit with the product
- DESIGN.md: no counting, no "how much is left", no streaks. The list shows words and dates only.
  The tension is "a set, not a log": this brief asks for a record per run, not a tally. The owner
  ruled for it this session; DESIGN.md's line is to be updated with the build.
- STRATEGY.md: advances Written by running and Trust. A history of runs is not a refused tally.
- Not doing: revision diff, revert, variants with lineage, child runs, a longer-lived "pursuit" above
  runs. Each is listed as a later slice.

## Persona panel
Not run. Planned as a no-code pass after slice 1 (see Slices).

## Slices
1. **A run keeps a whole record (L, data).** At the end of a run, store what that run read and
   gave, apart from the routine:
   - the routines it touched as they read when it ended (words and steps, called routines included);
   - every value given, with where, including ones a for each round later cleared;
   - its pause notes.
   The record is written once and never changed by editing the routine. *Done when:* editing a
   routine after a run ended leaves that run's record unchanged; a run that called another routine
   records both; an old run with no record is read as it is today; `DATA_VERSION` migration, export,
   import and undo are tested; the run's existing behaviour is unchanged.
   *Design choice for the builder:* whether to snapshot at the end only, or append a record as the
   run goes. Recommend appending the values as they are given (so cleared ones are not lost) and
   snapshotting the routines at the end. A named Revision is not needed in this version.
   *Built (2026-11-29):* values and pause notes are appended as given and the routines are copied once at the end, in
   `run.record` (a field of the run's body; no `DATA_VERSION` change, an unreadable record is kept and never written over);
   each part is capped (routines 64000 characters, values 64000, notes 16000) and what is left out is named, not counted;
   a one-off task keeps none. No screen shows it yet.
2. **Looking back (M).** The list and a run's record, as above. *Done when:* both are reachable
   by keyboard and screen reader, work with no network, and show no counts.
3. **Outcome (S–M).** An optional line on a routine, in words, set in Plan and in the New wizard
   (P-118). Shown on the runner and in the routine's tile. Optional "What came of it?" when a run
   ends, stored on the run. *Done when:* a routine with none shows no empty field; a skipped ask
   leaves no mark.
4. **Later, if the owner's use calls for it:** named revisions with a diff, revert, variants with a
   `copiedFrom` link, child runs, a pursuit level.

## Data and risk
- Adds fields to `runs`: additive, no table change if kept in the run's body JSON as other fields
  are. `Routine` gains an optional `outcome`. Needs a `DATA_VERSION` bump or the repo's "kept, never
  written over" handling for fields a newer version does not know.
- Risk: size. A record per run copies routine text; cap it and test large calls.
- Risk: the engine files have uncommitted changes in the owner's working tree (2026-11-28:
  `run.ts`, `runView.ts`, `useStore.ts`, `types.ts`, `migrate.ts`). They belong to the in-progress
  spec `.kiro/specs/routine-executions` (several open executions per routine, with an optional
  `Run.label`) and to P-118 plan edits (group, ungroup, duplicate, multi-remove). That spec is the
  *open* half of separating executions from routines; this brief is the *ended* half (a kept record).
  Land and commit that work first, then build slice 1 on it, reusing its Execution vocabulary.
- Undo: a run's record is written at the end and ended runs are not edited, so Undo of the end
  must remove it.

## Alternatives considered
- Do nothing: runs stay readable only as their last values.
- Named revisions now: more machinery and a pin-or-follow choice; the owner chose the smaller version.
- Snapshot only values: cheap, but a run could not show the steps it followed.

## Decision requested
Build slice 1 now? **Go** (the owner has said go to the smaller version) / **Go, but change …** /
**Not now** / **No**. Open: the order of slices 2 and 3, and the working-tree changes to settle first.
