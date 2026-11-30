# Requirements Document

## Introduction

The app keeps a person's routines (their own ways of doing things) and runs them one small step at a time. The data model already stores a routine (collection `routines`) apart from each run of it (collection `runs`, each with a `routineId`). The product rules and several code paths nevertheless allow only one open run per routine ("one routine, one run going"):

- `start` in `src/domain/run.ts` resumes the open run of a routine instead of making a new one.
- `homeTiles` in `src/domain/runView.ts` keys open runs by routine, so home shows one tile per routine.
- `startRoutine` in `src/store/useStore.ts` treats Start as Resume when a run of the routine is open.
- `planView` for a routine picks one open run of that routine.
- The remove-routine edit refuses with `has-run` while any run is open.
- `docs/DESIGN.md` describes a routine's tile with one Resume and one Start.

As a result, a person with a "Drawing" routine who starts it cannot start a second, separate drawing session (different inputs, different asks, different context) until the first one ends.

This feature separates the routine (the reusable definition) from its executions (runs of it). A person can have several open executions of one routine at once. Each execution keeps its own place, values and pause note, and the person can resume each one on its own. The rule "one thing runs at a time" stays: at most one execution is running, and the others rest paused or waiting.

Out of scope: running two executions at the same moment, sharing values between executions, and any change to how a routine's steps are planned or edited.

## Glossary

- **Routine**: A named, reusable sequence of steps kept to be run again, stored in the `routines` collection. It holds no values of a run.
- **Execution**: One run of a Routine, stored in the `runs` collection with the id of its Routine. It has its own place, values, pause note, status and queue position. In the user interface the word "run" is kept where it is used today.
- **Open_Execution**: An Execution that has not ended.
- **Execution_Label**: Optional words, 1 to 60 characters, that the person gives an Execution to tell it apart from other Executions of the same Routine.
- **Execution_Store**: The state layer in `src/store/useStore.ts` and the engine in `src/domain/run.ts` that start, resume, pause, end and read Executions.
- **Home_Queue**: The home screen's single ordered list of rows, one row per Open_Execution.
- **Start_Prompt**: The search prompt that lists routines and runs to start or resume, built by `searchStarts`.
- **My_Routines**: The screen at route `/go/routines` that lists every named Routine that is not removed.
- **Runner**: The screen that shows the running Execution one step at a time.
- **Plan_View**: The Plan screen, where the person changes a Routine.
- **Backup**: The exported file of all stored records, in data format version 2.
- **Undistinguished_Execution**: An Open_Execution that has no Execution_Label.

## Requirements

### Requirement 1: Start a new execution alongside open ones

**User Story:** As a person with a routine such as drawing, I want to start a new execution of that routine while another one is open, so that each piece of work stays separate.

#### Acceptance Criteria

1. WHEN the person asks to start a new Execution of a Routine that has at least one step, THE Execution_Store SHALL create a new Open_Execution of that Routine at the Routine's first step, whether or not that Routine already has Open_Executions.
2. WHEN a new Execution is created, THE Execution_Store SHALL leave every other Open_Execution unchanged in place, values, pause note, queue position and status.
3. IF the person asks to start a new Execution of a Routine that has no steps, THEN THE Execution_Store SHALL refuse with the reason `empty` and create no Execution.
4. IF the person asks to start a new Execution of a Routine that is removed, THEN THE Execution_Store SHALL refuse with the reason `gone` and create no Execution.
5. WHEN a Start press arrives while the Execution that the previous Start press of the same Routine created is running, THE Execution_Store SHALL answer with that Execution and create no further Execution.
6. IF a different Execution is running when the person asks to start a new Execution, THEN THE Execution_Store SHALL refuse with the reason `running`, name the running Execution, and create no Execution.

### Requirement 2: Keep each execution separate

**User Story:** As a person, I want each execution to keep its own place and values, so that different inputs and asks never overwrite each other.

#### Acceptance Criteria

1. THE Execution_Store SHALL keep the frames, values, pause note, wait state, queue position, status and Execution_Label of each Open_Execution separately from those of every other Open_Execution of the same Routine.
2. WHEN a value is given in an Execution, THE Execution_Store SHALL store the value on that Execution only.
3. WHEN Next, Done, Step in, Step out, Jump to, Back, Pause or Start over is applied to an Execution, THE Execution_Store SHALL change that Execution only.
4. WHEN a new Execution of a Routine is created, THE Execution_Store SHALL start that Execution with no values.
5. WHEN a Routine is run as a step inside an Execution, THE Execution_Store SHALL keep the nested run inside that Execution and create no separate Open_Execution of the called Routine.

### Requirement 3: Tell executions of one routine apart

**User Story:** As a person, I want to tell my open executions of the same routine apart, so that I resume the one I mean.

#### Acceptance Criteria

1. WHERE the person gives an Execution_Label to an Execution, THE Execution_Store SHALL store the label on that Execution and show it on every row and tile of that Execution.
2. WHEN the person sets or clears the Execution_Label of an Open_Execution, THE Execution_Store SHALL apply the change to that Execution only and offer Undo.
3. IF the person gives an Execution_Label that is empty after trimming spaces, THEN THE Execution_Store SHALL store no label on that Execution.
4. IF the person gives an Execution_Label longer than 60 characters, THEN THE Execution_Store SHALL keep only the first 60 characters.
5. WHILE a Routine has two or more Open_Executions, THE Home_Queue SHALL show on each row of those Executions the Execution_Label if present, the step the Execution is at, and when the Execution was started.
6. WHILE a Routine has two or more Open_Executions, THE Runner SHALL show the Execution_Label, or when none is set the time the Execution was started, beside the Routine's name.
7. THE Execution_Store SHALL name an Execution to assistive technology by its Routine name, its Execution_Label if present, and the step it is at.

### Requirement 4: Resume a chosen execution

**User Story:** As a person, I want to resume any one open execution, so that I can pick up exactly the piece of work I put down.

#### Acceptance Criteria

1. WHEN the person resumes a given Open_Execution, THE Execution_Store SHALL make that Execution the running one, at the place it was put down, and leave every other Open_Execution unchanged.
2. IF a different Execution is running when the person resumes an Open_Execution, THEN THE Execution_Store SHALL refuse with the reason `running` and name the running Execution.
3. WHEN the person opens Plan_View from a given Execution, THE Plan_View SHALL show that Execution's place and its "Resume at" button SHALL resume that Execution.
4. WHEN the person opens Plan_View for a Routine with no Execution given, THE Plan_View SHALL read the place of the Open_Execution of that Routine that was touched last.
5. WHEN the person leaves a run through Home or Back, THE Execution_Store SHALL keep that Execution open at the step it was at.

### Requirement 5: List every execution in the home queue

**User Story:** As a person, I want home to list every open execution as its own row, so that I see all my unfinished work in one queue.

#### Acceptance Criteria

1. THE Home_Queue SHALL show one row for each Open_Execution, including two or more rows for the same Routine.
2. THE Home_Queue SHALL identify each row by the id of its Execution and not by the id of its Routine.
3. WHEN the person moves a row in the Home_Queue, THE Execution_Store SHALL change the queue position of that Execution only.
4. WHEN an Execution ends, THE Home_Queue SHALL remove the row of that Execution and keep the rows of the other Executions of the same Routine.
5. WHEN a Routine is on home, THE Home_Queue SHALL offer Start for a new Execution of that Routine whether or not the Routine has Open_Executions.
6. THE Home_Queue SHALL mark the first row that is not waiting as next, counting every Open_Execution as its own row.

### Requirement 6: Choose between resume and start new

**User Story:** As a person, I want to choose between resuming and starting anew when I pick a routine, so that Start never silently drops me into an old execution.

#### Acceptance Criteria

1. WHILE a Routine has no Open_Execution, THE My_Routines row menu SHALL offer Start for that Routine.
2. WHILE a Routine has one or more Open_Executions, THE My_Routines row menu SHALL offer Resume for each Open_Execution, each named by its Execution_Label or start time, and Start new.
3. WHEN the person types in the Start_Prompt, THE Start_Prompt SHALL list each Open_Execution whose Routine name, Execution_Label, step or pause note matches, as a row of action `resume`.
4. WHEN the person types in the Start_Prompt, THE Start_Prompt SHALL list a Routine with action `start` whether or not that Routine has Open_Executions.
5. WHEN the Start_Prompt receives Return with no text typed, THE Start_Prompt SHALL take the first row of the Home_Queue.

### Requirement 7: End one execution without affecting others

**User Story:** As a person, I want to end one execution without disturbing my others, so that finishing a piece of work leaves the rest alone.

#### Acceptance Criteria

1. WHEN the person ends an Execution, THE Execution_Store SHALL end that Execution only and keep the Routine and every other Open_Execution of it.
2. WHEN the last step of an Execution is done, THE Execution_Store SHALL finish that Execution only.
3. WHEN the person ends a paused Execution, THE Execution_Store SHALL ask first, naming the Routine and the Execution_Label if present.
4. IF the person asks to remove a Routine that has one or more Open_Executions, THEN THE Execution_Store SHALL refuse with the reason `has-run` and leave the Routine and its Open_Executions unchanged.
5. IF a Routine removal is refused with the reason `has-run`, THEN THE Execution_Store SHALL say how many Open_Executions of the Routine remain.

### Requirement 8: Apply routine changes to all executions

**User Story:** As a person, I want changes to a routine to reach all its executions, so that a sharpened way of doing something applies wherever I am in it.

#### Acceptance Criteria

1. WHEN a change to a Routine is saved in Plan_View, THE Execution_Store SHALL make every Open_Execution of that Routine read the saved Routine.
2. WHEN a name that a step gives is renamed in Plan_View, THE Execution_Store SHALL rename that name in the Routine's steps and in the values of every Open_Execution of that Routine in one change.
3. WHEN an item is added to a kept list of a Routine, THE Execution_Store SHALL store the item on the Routine, so that every Execution of that Routine reads it in its next sitting.
4. IF a saved change to a Routine removes the step an Open_Execution rests on, THEN THE Execution_Store SHALL move that Execution to the nearest remaining step by the same rule used for a single Execution today.

### Requirement 9: Keep existing data working

**User Story:** As a person with existing data, I want my current runs to keep working, so that adopting this change loses nothing.

#### Acceptance Criteria

1. WHEN the app loads data stored before this feature, THE Execution_Store SHALL read every stored Run as an Open_Execution or an ended Execution without rewriting it.
2. THE Execution_Store SHALL write Executions in data format version 2 with no new required field.
3. WHERE an Execution has no Execution_Label, THE Execution_Store SHALL store no label field on that Execution.
4. WHEN Open_Executions of one Routine are written to a Backup and read back, THE Execution_Store SHALL restore the same set of Executions, with the same ids, labels, places and values.
5. FOR ALL data containing any number of Open_Executions of one Routine, exporting a Backup then importing it then exporting again SHALL produce an equivalent Backup (round-trip property).
6. IF a Backup holds two or more Open_Executions of one Routine, THEN THE importer SHALL import all of them.

### Requirement 10: Remove the one-run-per-routine assumption

**User Story:** As a maintainer, I want the one-run-per-routine rule removed from every place that assumes it, so that behavior is the same on every screen.

#### Acceptance Criteria

1. THE Execution_Store SHALL select an Execution by its own id wherever it acts on a given Execution.
2. THE Execution_Store SHALL select an Execution by the id of its Routine only where the action concerns a Routine and not a given Execution, namely Start new, Plan for a Routine and Remove.
3. FOR ALL sequences of Start, Pause, Resume, Next and End applied to Executions of one Routine, the Execution_Store SHALL keep at most one Execution running (invariant).
4. FOR ALL sequences of Start, Pause, Resume, Next and End, applying a verb to one Execution SHALL leave the stored record of every other Execution equal to its record before the verb (invariant).
5. THE `docs/DESIGN.md` document SHALL state that a Routine may have several Open_Executions and describe the Execution_Label, the Home_Queue rows and the My_Routines menu defined in this document.
