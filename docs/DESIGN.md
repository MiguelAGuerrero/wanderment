# Design rules

These are the product rules for the app this repository now holds. They are distilled from the
design, [`product/briefs/B-11-context-stacks.md`](product/briefs/B-11-context-stacks.md) (with its
[journeys](product/briefs/B-11-journeys.md) and [capabilities](product/briefs/B-11-capabilities.md)).
Change them deliberately.

**Where two sources disagree, this order wins:** the owner's notes
([`product/owner-notes.md`](product/owner-notes.md), newest first), then B-11 §9b and §9c, then this
file, then the rest of B-11. B-11 marks some items *(proposed)*: those are a designer's answer to a
gap, not the owner's decision, and are not rules until the owner takes them.

**The app has no name yet** (owner, 2026-11-24: "let's not worry about the name for now"). The
repository, the database and the storage keys are still called `wanderment`; that is a leftover, not
a name. Write "the app".

Each thing below is marked **built** (in the app today) or **designed, not built yet** (in B-11, not
in the code). Never describe the second kind as existing, in the app or in a report.

## What it is
**Not what you have to do. How you do it.** The app keeps a person's *ways* of doing things —
routines in their own words — and runs them with the person, one small step at a time.
- You open it to take up one of your ways and do it now: Resume what you put down, Start a routine,
  or make one with + New. *(P-96: the "I'm going to …" prompt that declared it is gone.)* It is not a
  log and not a reflection tool.
- A routine is the person's own know-how, written down as they discover it and sharpened each time
  they run it. It stays to be run again; it is not a task that disappears when done.
- Any step can be broken into smaller steps until it is easy to start.
- A routine grows and changes as it is used (§9c) — but **planning and running are two different
  activities and must never look alike** (owner, first real use, 2026-11-25): "plan, execute, plan,
  execute is the type of context switching I had in mind, but the app blurs the two". Adding a step and
  breaking one down are planning; they are welcome mid-run, in a view that is unmistakably not the
  runner, and coming back to the app must show at a glance which of the two you were doing. *(Built,
  P-90: planning has its own surface, **Plan**; the runner hosts none of it.)*

## Model
- **Step** *(built)*: a line of the person's words.
- **Values** *(built, P-96; B-15 journeys 1–4, 8)*: in Plan a step **gives** a name (its menu:
  **Gives…**, a sheet with the name suggested from the step's words: "Select the subject matter" gives
  `{subject}`); a later step's words use it as `{name}`. Names are 1–40 characters, compared without
  case; `{{` and `}}` are literal braces. Renaming a name (Gives… on the step that gives it) renames it
  in that routine's steps and in its open runs, in one change; "Gives nothing" or removing the giving
  step leaves the readers' words as they are, and they **ask** when run. A step that gives a name is
  not broken down. Values belong to the **run**, never the routine (*P-108:* a for each's kept list is the one
  exception — it belongs to the routine), and every value is stored as a
  list of text items (one item is the usual case; a plain step shows them joined in words). **Scope:**
  a routine run inside another reads names given above it; a name a routine gives anywhere inside
  itself is its own — never filled from outside, never overwriting the outer value. A step reading a
  name nothing gave asks for it in place. A new round after "Repeat from here" clears the values given
  after the divider (those steps ask again) — and a value whose giving step was removed in Plan; starting
  a routine again starts empty. **Values follow the place** *(P-110; the owner: "the place where you are … establishes
  this as the intended or expected state at that point in terms of values declared")*: a value is held only while the
  step that gives it is above the place (or is the place: its own field). **Moving the place back** — Jump to,
  Start over, a new round — **clears the values given at or below where it lands**, said ("Cleared {name}"; after a
  Jump, "Jumped from … · Cleared {name}") with the move's one Undo, which brings place and values back. *(P-111, the
  owner: "Back keeps it")* **Back clears nothing**: Back onto the giving step shows its value in that step's field, to
  keep or change; one passed back over is hidden until the run reaches it again. *(P-111, the owner: "A Plan edit never
  clears a run's values")* A Plan edit (a drag, a move, a remove) that puts a giving step below the place leaves its
  value stored — hidden while the step is below the place, shown again in its field when the run reaches it; no later
  move deletes it (only a move of the place back over it, as above). **A value is
  asked only at its giving step, never ahead**: a step reading a name a later step of its routine gives does not ask
  for it (its words show `{name}` as written); a step reading a name whose giving step was passed and left empty
  still asks (the giving step is above). A for each's rounds, its collected lists, kept lists and a call's own copies
  keep their rules; a list given again from inside a loop is held across its rounds. Values a run stored before
  P-110 that break the rule are **corrected on read** — not shown, not read, never deleted by reading — and a move
  settles them: a Next that reaches their giving step shows them there, in its own field; a Jump past that step
  without reaching it clears them (said, with Undo). What cannot be read is kept. A value is at most
  2,000 characters. *(P-98, built: values passed to a routine used as a step — see **Calls**.)* *(P-107, built:
  for each — see **For each**.)* (Designed, not built yet: values that arrive later.)
- **For each** *(built, P-107; B-15 journeys 6–7, B-16; the owner: "For each … regular for loop")*: a **loop block**
  over a name given above — "For each concern in {concerns}". Stored as a step broken down (a row `{ id, ref }` to an
  unnamed sequence whose words are that sentence) carrying `each: { item, list }`, so **an older build reads it as a
  step broken down** (Step in; the item asks); nothing is converted. Made from Add's **For each…** (beside A routine;
  *P-107: only once the routine gave a name — P-108: always, for a list of its own*): a sheet of ready-made sentences, one per name given, "concern in {concerns}"
  (the item is the list's singular; a name that is not a plural gets " item"); a tap adds the block at the end and
  opens a field inside it for its first step ("@" there adds a routine, called for each item). Its row in Plan opens
  like a step broken down, its steps read `{concern}` (never "asks"), it says "gives {a}" for what its steps give; its
  ··· reads **Add a step inside · Add a step after** · a line · **Remove** (no Edit: its words are the sentence). Its
  item and list are renamed with the name. **A name a for each reads is a list**: its giving step's field opens a
  **list sheet** — one row per item, each with its ×, **+ Add another**, Return in a row opens the next, the filled
  **Keep**, Close; several lines pasted into a row offer **Split into N rows** / **Keep as one** (nothing is split by
  itself, never at commas); a replaced or cleared list says "Changed / Cleared {name}" with an Undo that puts its items
  back. **Running:** arriving at the block goes into it, at its first item — it is never a step to rest on; an empty
  list (or none given) passes straight through, as Next would. Inside, the path reads "<routine> › For each concern",
  the values row reads **"concern 2 of 3: time"**, the item reads in the steps and goes to a call inside by name. A
  for each is a level of its own for values: **each round clears what was given inside it** (those steps ask again),
  and what each item gave is **collected** after the block — one list under its name, in order (B-16, "a for each
  collects"; one name given more than once is one list). **Giving the list again shows it to adjust — the only way a
  list changes**: a step inside the block that gives its list gives it where the list is held, so the block **keeps
  its place** (the item it is on, by its words), **carries on to items added**, and **ends past the last**. The list's
  value sheet shows its items as rows, with no Keep. Step out leaves the loop (what this item gave is collected),
  with "Left For each concern" and Undo — and *(F-1)* so does a Jump forward past it. *(F-1, the owner: "Back keeps
  it")* Back from the step after the block goes in, onto its last item's last step; Back from an item's first step
  goes to the item before's last step. A round gone through again shows what it gave then in its steps' fields (read
  from its share of the list, not stored again); its end replaces that share, in its place. Start over on its level starts from the first item. A for each keeps its
  place by **the list it last saw** (`eachSeen` on its level) compared with the list now — not by its item's words
  alone — so an item taken out before it, a repeated item or one reworded in case never makes it skip or repeat one.
  *(P-108, built; B-16)* **A list of its own**: For each…'s sheet also takes a name for a list the block declares
  itself (a name the routine does not use yet), with **Ask each run** (`each.own`: arriving at the block rests on its
  row and asks for the items in the list sheet; Next goes in, or past it with none; the list is the block's — on its
  row and inside it only) or **Keep it here** (`each.kept`, `each.refs`: a **kept list**, the routine's own, across
  runs). A kept list's items are rows under the block in Plan with **+ Add**, and its routine's tile (with a run
  going) has **+ <list>** — both open the list sheet with a new row focused; Keep is one change, said ("Added “eyes” to
  {subjects}") with Undo. Running over it never uses it up and **nothing counts it** (the values row reads "subject:
  arms", no "of"). A sitting goes through the items it began with: one added (from Plan, the tile, or a step inside
  that gives the list — shown it to adjust, written to the routine) **comes round in the next sitting**; one taken out
  is not come round to. A kept list stored in a shape this version cannot read is read as far as it can and never
  written over; an older build reads either kind as a for each over a name nothing gave, and passes it. **Values that
  are routines**: a giving field offers the person's routines as words are typed in it (from the start where a
  routine row reads the name) — "Use the routine <name>"; one chosen is held **by reference** (`refs` beside the
  value's items: its id and its name then; the words stay for older builds), so a rename or a new step in Plan follows
  it, and a removed one reads "<name> (removed)". A list may hold routines, each with words after its name. **A routine
  row can take a value's name** — `▤ {way}`, stored as the step `{ text: '{way}', slot: true }` (an older build reads
  the step "{way}"), added from Add's **A routine** (the names given above first) or **"@"** (after the names, as
  routine rows); its ··· has no Edit, Gives… or Break it down. On the runner it shows the routine held with Step in
  (its inputs by name where it runs; what it gives is handed back as a call's); held words read as words with no Step
  in, and so does any step typed as words. A routine value is drawn with the routine mark wherever values show. What
  a run chooses is never stored on the routine (owner: "Edit Plan by hand"). (Not built: renaming the item from the
  block's menu; reordering a list's rows; a routine's typed inputs carried with the value; a call row giving a
  routine; kept lists shared between parts — B-16, parked. *(P-113: a routine calling itself is built — see **Routine**.)*)
- **In any order** *(built, P-99; B-16 rule 3 and "With P-99"; the owner: "a thread has managed its own state … done once
  that single thread returns")*: a block whose **parts** are taken up in any order, each a step or a step broken down.
  Stored as a step broken down (a row `{ id, ref }` to an unnamed sequence "In any order") carrying `any: true`, so **an
  older build reads it as a step broken down** (its parts one after another); nothing is converted. Made from Add's **In
  any order** (beside For each…; its first part is typed inside it at once); its row opens as a view of its own (P-111)
  whose Add reads **Add a part** (no routine, for each or block inside a block); its ··· reads **Add a part · Add a step
  after** · a line · **Remove**. **Running:** arriving rests on its row, which offers the parts (each with where it
  stands); a part taken up runs as its own thread — its **own place and values** (a part broken down goes in at its first
  step; parts never read what another gave) — and the filled button reads **Start <part>** / **Resume <part>** (the part
  put down last). Next past a part's last step **returns** it ("finished"); Step out of it **stops** it ("stopped") —
  *(F-1)* Step out of a call inside a part leaves only the call; Back
  from a part goes to the row, putting it down where it is. *(F-1)* Back onto the row from the step after the block puts
  each part that gave something down with what it gave; passing the block again joins anew in place of it. A Jump
  forward past the block, or a Plan Remove of it while inside, joins as Step out does; a Jump back past it says what it
  drops ("Cleared {name}", with the Jump's Undo). A record of parts saved by a newer version offers no part and says so
  ("These parts were started in a newer version of the app"). **The step after the block is reached only when every part has
  returned or been stopped** (Next on the row is refused until then); Step out on the row — or on a step part — leaves the
  block, stopping the rest (parts cannot outlive it), on the first layer too. What the parts give under one name is
  **collected into one list in the order given** after the block. Each part's place, values and end are kept on the
  level holding the row (`parts: { row, list }`); one this version cannot read is kept, never written over. **Where every
  part stands** (the tree view): the pull-up panel lists every part of every block the run is in — "at <step>" with its
  values in place, "waiting for <words> · since <day>", "first: <step>" (a part broken down not taken up yet),
  "finished", "stopped"; the part the run is in marked HERE and "you are here" — and a tap takes one up (putting down the
  one the run is in, said "Took up “<part>”" with Undo); a paused or waiting tile's ··· **In any order…** opens the same
  view, a tap taking the part up in the runner. A tile reads the part last touched: "<part> · at <step>". No count,
  percentage or "left". (Parked, the owner: a finished part taken up again when its list grows, and the step after the
  block waiting again.)
- **Calls** *(built, P-98; B-16, B-15 journey 5)*: a routine used as a step is a **call row** — stored as the
  routine's id with its name then (`words`) and, per input, what fills it (`with`). Its **inputs** are the names
  its steps read that nothing in it gives (its own calls' unbound inputs too); it **gives** every name it gives.
  The row reads the routine's name with ▤, then a line per input — `with {x}` (by name), `with {y} as x`, `with
  <words> as x`, or `asks {x}` (asked where it is read) — each a target opening its sheet ("<routine> with {x}": the
  names given above, Ask when it runs, Words with the filled Keep, Close), then "gives {a}, {b}". An input
  resolves typed words → the bound name where the call runs → asked; on Step in each is the called routine's
  **own copy** (changed inside, the caller's stays), and the values row says where it came from ("· from <step>").
  Leaving it (Next past its last step, or Step out) **hands back** only what its row gives; its other names stay
  its own. One name given more than once in a routine — two calls, or a call and a step — is **one list**, in the
  order given. *(F-1)* Each item of that list keeps who gave it (`givers`, beside the items; an older build leaves
  them as they are, and ones out of line are not read), so **a row that gives again replaces its own share**, never adds
  it twice; stepped into again after Back, what the call handed back is in its giving steps' fields, to keep or change. **A step owes what its insides give**: Next on a call (or a step broken down: only names read
  outside it) not stepped into, or Step out before its giving steps, first shows a sheet with a field for each
  owed name still empty and the filled move (Next / Step out) — never anything extra on the step itself (the
  owner: no options while running a step); left empty, a later step asks. Renaming a name renames it in the
  calls' bindings (and a call that took it by name keeps getting it). A call to a **removed** routine reads
  "<name> (removed)", shows no inputs and can't be stepped into (Next passes it). Older builds read a call as a
  plain Step in. Optional inputs (blanks) are not built: an input with no value asks where it is read.
- **Wait step** *(built, plain)*: a deliberate step, "Wait for: <words>". Reaching it means
  everything before it is done, to the person's knowledge. A run resting on one reads as *waiting*,
  with since when, in words only. *(P-102, the owner: "'Make it wait' is retired now".)* Nothing makes a
  new one; a wait stored by an earlier build is kept, read and run, and its menu offers **Make it a step**.
- **Routine** *(built)*: a named, ordered sequence. Each item is a step, a wait step or another
  routine. It has one divider, **Repeat from here**: items above run once, items below repeat —
  **until I'm done** (the default) or **a number of times** the person sets. With no divider it runs
  once through. **A routine can call itself** *(built, P-113; B-16 "A routine can call itself"; the owner, 2026-11-28:
  "Unpark self-calls")*, directly or through another: Plan adds it as any call (Add's **A routine**, "@", Make it a
  call), and says nothing against it. In Plan such a row is **closed** — never opened in place — and says so in words
  where a row that opens has its chevron: "this routine" (one open above it, when planning another: "open above").
  Running, **each call is its own level with its own inputs passed in**, exactly as a call to another routine (typed →
  by name → asked; the callee's own copy) — "Find out ▢" passes each lead as the inner {question}. Listing nothing is
  where it stops. **Depth is bounded**: a run holds at most 64 levels; there Step in says "Can’t step in any deeper"
  and the run stays where it is — Next passes the call and Step out leaves the level (never a lockout). **A level is
  named by the value it was called with** (B-16; the owner: "Yes, with '…'"): a level whose routine is open below it
  too reads "<name>: <value>" — the caller's name for it when passed by name ("lead: pricing"), else the input's; a
  value over 60 characters is cut with "…" — in the runner's path, Step out's name and notice ("Left lead: pricing"),
  Start over, Jump to… and the home row; the for each holding the call is not named again ("Find out › lead:
  pricing"). Inside a routine calling itself the runner's path is the first › … › the last two ("…" is plain text,
  never a control; no count). (Older builds read the rows as calls; their Plan refuses to add one, and their Step in
  goes in but asks the inputs again — a level they entered so has no input stored, and asks it here too.) *(P-96: its last Next finishes it either way; an
  "ends here" stored by an earlier build is kept and read, and no longer offered.)*
- **Run** *(built)*: a routine being carried out — where the person is at every level (including the
  round), running or paused *(P-101: a `mode: 'plan'` stored by an earlier build is kept and read as paused; nothing writes it)*, a pause reason (the Pause note), and a definite
  end. **A change made in Plan changes the routine** (owner, B-12): nothing is "for this run only",
  and there is no Keep — *(P-115)* once saved: until Save it is the routine's draft, and a run (and home) read the
  routine as saved. (Runs stored before P-90 may still carry this-run changes. They are read as
  before; the first time Plan is opened on such a run they are kept in its routine, in one write,
  with a notice saying so and an Undo. Never at load.)
- **A breakdown** *(built)*: Break it down, on a step's menu in Plan, turns that step into a sequence
  of its own, unnamed, in the routine. Unnamed things are not listed, but typing their words finds
  them.
- **Tags** *(built, P-97; the owner: "maybe tags and alphabetical sorting")*: a routine's own words for sorting it
  ("drawing", "daily"), kept in its body as `tags` — each trimmed, no "#" stored (shown with one), once without
  case, in the order typed; a routine stored without them has none (nothing is converted). Typed in the **Tags
  sheet** (Plan's routine ··· → **Tags…**, or a My routines row's ···): a field where a comma or Return makes a
  chip, each chip "#tag ×" removes itself, **Keep** (filled) keeps them — with what is still typed — and Close
  leaves them as they were. Keep is one Plan edit (its Undo in the routine's menu, and Ctrl/⌘+Z). Plan shows
  them under the heading.
- **Places** *(built, P-109; B-18 slice 1; the owner: "a reference … to ease the burden of remembering where and how I
  was working")*: where a routine's work lives, kept on the routine as `places: { id, name, where }[]`, in the person's
  order; a routine stored without them has none (nothing is converted), and a field in another shape (a later
  version's) is kept and never overwritten (Places… then offers no edits). **Where** is a pasted address or plain
  words. **Only an `http:` or `https:` address opens** — by its own text (it starts with `http://` or `https://`,
  any case, holds no space or control character and names a host); everything else — `javascript:`, `data:`,
  `file:`, `vbscript:`, another app's own scheme, a relative path, words — is shown as words and opens nothing,
  whatever brought it (typing, paste, an import). An address is shown by its host ("notion.so": "www." dropped; a
  host in other scripts in its ASCII form), never whole; opening hands it to the system and asks nothing back — on
  the web a new tab with `noopener`, never the app's own window — and the run stays exactly where it is. Seen in
  three spots: **under Plan's heading**, after the tags, the names in a line (the link mark, then "Design doc ·
  The brief · Sketchbook"), wrapping, each a full target — an address opens ("Open Design doc, notion.so"), words
  open Places at that row ("Sketchbook, left shelf"); **on a home tile**, one mark-only door (the link
  mark, "Places for <routine>") in its foot after Resume and Plan, before ···, only when the routine has places — it
  opens the same list to open, nothing to edit; **in the runner's pull-up panel**, under what it holds, "Places"
  (inside a routine used as a step: the run's first routine's, then "Places in <routine>"). Never on the runner's
  face. **Places** *(P-118: a pushed page, ← Back top-left, so a row's ··· menu opens over a page, never over a sheet; was the Places sheet)* (Plan's routine ··· → **Places…**, named routines): "Places for <name>", rows of name
  and host (or words), each row's ··· an anchored menu — **Change** · **Move up** · **Move down** · a line ·
  **Remove** (red); **+ Add a place** opens Name and Where in place with the filled **Add** (Change: **Keep**) and
  Cancel; ← Back its way out *(F-2: Where has one line under it, "A web address, or where it is in words"; the tile's
  door says "Change these in Plan", and places saved in a newer version's shape "Saved by a newer version of the
  app: read only here")*. Every change is one Plan edit, said on the page ("Added / Changed / Moved / Removed
  “<place>”") with its Undo and ×, its Undo also in the routine's menu and Ctrl/⌘+Z. Copy copies places. **Typed
  addresses** *(journey 4)*: each http(s) address in the step's words, a value in play or the pause note gets an
  **"Open <host>"** row in the panel (and, for a value, in the value sheet); the words themselves stay words. The
  import preview counts places with the routines ("2 routines with 3 places"). (Designed, not built yet: other
  apps' own schemes, B-18 slice 2, only if the owner's phone check shows a need.)
- **One version per name.** A name always means one routine. To vary, copy — *(built, P-98)* **Copy…** on Plan's
  routine ··· and a My routines row's ···: a sheet with the name (suggested "<name> (copy)"), the filled Copy (a
  name in use is refused: "! Another routine has this name"); the copy has the same steps (its steps broken down
  copied too, its calls the same routines) and is said, "Copied “X” as “Y”", with Undo.
- **Designed, not built yet:** **blanks** (an optional input in a routine's name or steps, "Apply to
  ▢ employer"; it never asks); **child runs** (the same routine for different values, each at its own
  place); **reactions** (a named outcome on a wait step that holds one or more steps or routines —
  never empty, never a bare yes/no); **things set going** ("Wait for this later…" on a step makes a
  wait tied to it; until it is waited for, that thing is listed as "waiting on: <the wait's words>");
  and Group. Running a routine that is already an item (Step in) is built; *(P-98)* so is adding one in
  Plan.
- The first layer — a routine shown on home — is nothing special and has no name in the app.
- **Never shown as words:** frame, thread, stack, pointer, parameter, foundation, async, promise.

## The verbs
**Start, Resume, Pause, Done, Next** (owner, §9b) — and **Plan** (owner, B-12), with the moves **Step
in** and **Step out** (owner, P-101: "a debugger style fits … the model … is a call stack"). They must
read as one set; no word is chosen for how it sounds alone. *(P-101, ruling 4)* A run is **running or
paused** — nothing else: Plan is a view, not a state, and "planning" is never shown.
- **Start** begins a run (it is not offered for a routine with no steps yet) — **always a new
  run**, even when the routine has others open (see **Several runs of one routine**). **Next** goes to the
  next step; on a wait step it reads **"It's happened"**.
- **The moves** *(built, P-101)*: the runner's bottom row — **Step in** (when the step has steps),
  **Step out** (finish this level and go up one: the level is left and the run carries on above it, with
  "Left <level> · Undo" *(P-102 audit; was "Done with <level>": it is not finishing)* — it can skip steps; never offered on the first layer, where Next / Done
  covers it) and the filled **Next**. Next and Step in have no Undo.
- **Plan** *(built)* opens the Plan view: the word going in is Plan, the word coming out is **Resume at
  <step>** (Start for something never run). On the runner it is a door on the top line *(P-101)*;
  inside a call it reads **"Plan <routine>"** and opens that routine's Plan (under 340 px it says "Plan",
  its spoken name keeping the routine). Opening it from the runner pauses the run, plainly *(P-101:
  nothing marks the run "in Plan")*. *(P-103)* Plan opened from the runner opens **over** it and says so: its
  way out, top-left, reads **← Back to the run** (in Home's place) and — like the browser's Back — goes back to
  the runner where you were, the run taken up again.
- **Done** *(P-96)* finishes. *(P-103, the audit's blocker)* Done has its own mark, ✓ (Next has →), and for
  0.6 s after it takes Next's place — and after the runner appears or comes back (from Plan's Resume, a tile's
  Resume), whichever is later — a tap on it does nothing (it reads unavailable), so a quick second tap can never
  end a run. A key press on it, or Return on the note, is deliberate and is never held. On the runner the filled button reads **Done** (in place of Next) only
  when that press ends the whole run — on the last step, with nothing defined next; it ends the run
  and goes **home**, with the notice "Done with <name>" — *(P-102, the owner: "You should not undo a
  'Done'")* final: no Undo anywhere (notice, panel, Ctrl/⌘+Z), only the notice's ×. Finishing never opens Plan. Finishing a
  level early is **Step out** *(P-101; the panel's "Finish <level> now" is gone)*; on the first layer
  there is no early finish. In Plan, Done exists only at the edge (a run left there by an earlier
  build), as the right side door.
- **Pause** *(P-101, ruling 3)* says "I'm done with this for now": **❚❚ Pause** (the mark and the word;
  *P-103:* the first control at the top-left of the runner's top line, its one way out; spoken "Pause and go home") opens a small sheet, **"Pausing <name>"** — an optional note of one or more lines
  (prefilled with the note stored, if any), the filled **Pause**, Close (stay running). Pause puts the run
  down where it is — its place and values kept — and goes **home**. The note is the run's pause reason
  (the existing field): it reads under the "at …" line on its tile and, back in the runner, under the
  path, until the first move drops it; emptied and paused again, it goes. **The paused screen is gone**
  (its old address lands on home). There is no "Switch". (Before P-95 Home on the paused screen asked
  "Stop <name>?" and left the run as no one's; runs stored that way still read "at <step>", in their place.)
- **Start over** *(P-101 amendment, ruling 9)*: the run from its first step — the whole run ("Start
  <routine> over") or the level the run is in and the levels below ("Start <level> over", inside a call
  or a breakdown) — from the runner's pull-up panel, a paused tile's ··· and Plan's routine ··· (its
  Plan's routine). It asks first (the one confirm, *P-103*: "Start <name> over?" · "Your place and values in it
  go." · Cancel filled · Start over in red), then puts that level at its first step, round one, clears the values given inside it, and
  offers Undo (place and values). The same run, replaced in place (same id; a new verb, `restart`).
- **Home** is a place, not a verb on the runner *(P-96)*: Pause goes there. On Plan, ⌂ **Home** is in the
  band, at its **left** edge *(P-103; was the right, P-101 ruling 2)* — the one way out, top-left, on every full
  screen (the runner's ❚❚ Pause, Plan's ⌂ Home or ← Back to the run — *P-97:* or ← My routines, opened from there —
  My routines' ⌂ Home, Settings' and Jump's ←); it changes nothing.
- **End this run** *(P-103)*: a paused run's tile ··· offers it (not a run resting on a wait, nor the one running —
  the engine refuses both), after Start over, behind a line, in red. It asks
  first ("End this run of <name>?" — with the run's label when it has one: "<name> · <label>" — · "It ends where it is, with its pause note kept; the routine stays to start again."), then ends the whole run
  where it stands with the existing end verb (Done, for the whole run; its place and pause note are kept in the
  record) — final,
  as every finish: "Done with <name>", × only. The routine stays, to Start — *(P-97)* on My routines (it leaves home with its run).
- **One wording per meaning:** a paused run reads "at <step>" (with its values in place); a waiting one
  "waiting for <words> · since <day>"; Plan reads "at <step>" under its heading; a run at the edge (left
  there by an earlier build) "nothing next yet", on its tile and in Plan. A run an earlier build stored
  "in Plan" (`mode: 'plan'`) is read as paused — its stored mode kept, never written again.

## Interaction
- **One navigation scheme on every screen** *(built, P-96; P-101; P-103)*: the TOP is context, with the one
  way out first at its left (Plan's band: ⌂ Home — or ← Back to the run — then the word PLAN; the runner's top
  line: ❚❚ Pause, the path, Plan at its right; Settings' and Jump's ←; ⚙ on home, at the right). The BOTTOM, lowest, is the forward choice: the filled "Resume at <step>" or Start on Plan; on
  the runner the moves and Next (see *The verbs*). On home, the filled **Resume <step>** of the queue's top row,
  beneath the side doors *(P-100; was P-101 ruling 5: no filled button)*. Side
  doors: on home **My routines** (left, once there is a routine) and + New (right) *(P-97)*; on Plan **Edit** (left — **Cancel** in
  Edit, *P-115*) and Done at Plan's edge only (right). Rows and tiles carry only actions about
  themselves. Sheets: a title, the choices, the filled button keeps or applies, Close (lowest) leaves
  things as they were.
- **Notices** *(P-102, the owner: "the button should be an x to dismiss")*: every notice has a **×** at its
  right edge ("Dismiss", a full target) that puts it away and changes nothing (an Undo it had stays in the
  panel and Ctrl/⌘+Z). Where it offers Undo, **Undo** is a labelled text button beside its words, on the
  left, at least 24 px from the × — never the ↶ glyph alone. **Finishing a run is final**: "Done with
  <name>", × only. *(P-101, ruling 6)* A notice has its own row, in the flow — never over a row, a tile or
  the note. It goes at the next tap anywhere but on it (on the click, so nothing pressed moves) and at a
  screen change, so it is never shown on a screen other than the one where it happened — except that an
  action that itself changes the screen (the run ended: home; New and Plan's fold of an earlier build's
  changes: Plan; Jump to…: the runner; a routine removed: home) carries its notice there, once. Plan's
  edits give **no notice**: their Undo is the routine's ··· menu, **"Undo <edit>"**, while it is the
  last action (and Ctrl/⌘+Z) — *(P-103, audit F-4)* except **removing a step**, which says "Removed “<step>”"
  with its labelled Undo, as every Remove does.
- **One thing runs at a time.** At most one run is running. To take up another you pause first. The
  app opens where you left off: the runner while one runs, else home (a run at the edge: its Plan).
- **Several runs of one routine** *(built; was: one open run per routine)*: a routine may have more than one
  run open at once — each its own place, values, pause note and queue position; a run never reads or changes
  another's. The one-thing-runs rule is unchanged.
  - **Start always makes a new run.** A second Start while that routine's own run is running answers with that run
    (no third); a Start while a run of another routine is running is refused ("“<name>” is running. Pause it first.").
    Starting a new run while another of the same routine is paused clears the paused status they share, but the
    paused one keeps its place, values, note and queue position.
  - **A label** *(optional, up to 60 characters)* tells runs of one routine apart: a tile's ··· offers **Add label**
    (**Change label** once it has one) — a sheet with the field and Keep. Emptied, it clears the label. Each change
    is said, with Undo. A run without one is named by when it was started.
  - **Home**: one tile per open run, grouped by routine, the run touched last first in its group; the queue's order
    and moves are as above. A tile shows its label, and — when its routine has two or more open runs —
    **"Started <when>"**.
  - **My routines** keeps one row per routine. Its ··· offers one **Resume** for each run (named by its label, else
    "started <when>"), then **Start new**; with none going, **Start** as before. With two or more runs the row's
    second line reads **"N runs going: <labels>"**.
  - **The runner** shows **"<name> · <label>"**, or **"<name> · started <when>"** without a label, while the
    routine has two or more open runs. With one, the name alone.
  - **Search** offers a row for each open run that matches (on its label, as on the routine's name, step and pause
    note): **Resume**, or **Plan** for a run resting at the edge. A routine whose name matches also gets one
    **Start** row, matched on its name only (a routine with no open run has just its idle tile's Start).
  - **A run's record** *(B-20 slice 1; kept, not shown anywhere yet)*: a run that ends keeps a record apart from its
    routine, in the run's own stored body (`run.record`; no table, no `DATA_VERSION` change): **the routines it
    touched as they read when it ended** (its own, the ones its levels were in, and every routine its rows call or
    hold, nested ones too, each once, without a draft); **every value given, and where** (the levels it was typed at),
    including ones a for each round, Start over or a Jump later took away from the run; **its pause notes**. Values and
    notes are added as they are given (typing over a value replaces its entry; blanking it by hand removes it); the
    routines are copied once, at the end. Editing, renaming or removing a routine afterwards never changes a record.
    A one-off task keeps none; a run that ended before this keeps none and reads exactly as before. **No counts and no
    totals** are stored or shown. **Size:** each part has a limit (routines 64000 characters, values 64000, notes
    16000, a note 2000); at it, later items are left out whole (never cut in half), the part is named in the record's
    `cut` (names only), and nothing is refused: the run still ends. A record in a shape this version cannot read (a
    later `v`, or a part that is not a list) is kept bit for bit and never written over: read as no record, left in
    export, import, backup and hand-over. Looking back (the list and the record view) is **not built**.
  - **Remove** is refused while the routine has any open run; the notice says how many remain ("2 runs of it are
    still open."). Ending a run asks first, naming the routine and label.
- **Home is one queue** *(built; P-96, P-101, P-97; P-100, the owner: "The home view should really be a queue. Any
  ongoing runs would be the queue itself. And the new would be enqueue" — "One queue")*: every run going — running,
  paused or waiting — is a row, coloured like its note — the name, where it is ("at <step>": the step at the deepest
  level the run is in, its values in place, inverted), below its first level **where it sits** (a short path, "Practise
  drawing › Hand studies"; past three levels the first and the last two), and the pause note or what it waits for —
  in **one ordered list, no sections** *(was P-97: Ongoing and Finishing; P-117: headed **Up next** — see **The work queue**)*. The **top row** is what the
  filled **Resume <step>** at the bottom resumes *(F-2: spoken "Resume <step>, in <routine>"; while another run is
  running it is unavailable, with one line above it, "“<name>” is running. Pause it first.")*. *(F-1/F-3, the owner:
  "Step into the first step")* A row resting on a call it has not stepped into reads the call's first step, and its
  Resume lands there, inside the call (the pause note kept). A run started (+ New's routine started, or Start on My routines)
  goes to the **bottom**; a run that finishes leaves the list. Rows move by their **grip** (a drag; none narrower
  than 340 px) and by their **···** (Move up · Move down · To the top — only those it can make), each said ("Moved
  “<name>” up") with Undo — *(F-2)* and, on the web, Alt+↑ / Alt+↓ while the focus is in a row (the grip's
  `aria-keyshortcuts` says so). The order is stored on each run (`queue`, renumbered 1…n by a move; *F-3:* a `queue`
  this version cannot read is kept, never renumbered, and that row's own move is refused); a run with none —
  every run from before P-100 — stands by when it was started, so old data reads as home always showed it, the
  oldest first. A routine with nothing going is **not** on home: it is on My routines (its stored
  `home` mark is kept and written as before, and no longer read). Order never changes because of a pause
  *(P-101, ruling 5)*; the run touched last carries a small
  **"Last ran"** (in words; *P-110, the owner: "last is relative"* — was "last"). A run's tile **body** is its way back in — a button, "Resume <name>" (at the edge, "Plan
  <name>") — and *(P-103)* a visible **Resume** in words, where Start sits on an idle tile, with **Plan** beside
  it and **···** (*P-100:* the moves, a line, then — not running — Start over · a line · End this run, red, on a paused run). A paused tile has no ❚❚ (that mark
  is the runner's Pause alone); a waiting one keeps ⧗. *(P-103)* With no routines at all, home says one line,
  "Your routines will be here.", and + New is its one action; *(P-97)* with routines and nothing going, "Nothing
  going.", with My routines and + New. Home has **no title in words** (a heading for
  screen readers says "Home") and **no "I'm going to…" prompt**. **+ New** is the right side door: **New
  makes the routine only** — no run until Start. *(P-118, the owner 2026-11-28: "I actually thought like a step wizard of
  sorts"; "Yes, build the wizard"; "Plain dots". Was P-114/P-116: a sheet of its own with the starts, then the composer in
  Plan's look with "So far" under each question.)* New is **one full-screen step wizard** (`/go/new`, then
  `/go/compose/<id>?at=<n>` per question and `?at=review`), **each screen a history entry** — the browser's (and the
  system's) Back steps back through them as the wizard's Back does. **The bar, on every screen:** **✕** (Close, top-left: back
  to where New was opened — home, or My routines; nothing is made until a start is chosen), the title **"New routine"**,
  and **plain dots** at the right, one per screen (the first, each question shown, the review), this one filled; a screen
  reader hears "Question 2 of 4" (the review: "Review") — never a number on screen. A follow-up comes into the count once
  its list is typed. **The first screen:** the heading and field label **"What do you want to do?"** (placeholder **"e.g. learn
  to play piano"**, dimmer than typed words: an example, never read as an answer), then the five **starts** as full-width
  cards, each its name and its line — Work it out "figure it out as you go", Make it "something to build or finish", Learn
  it "something to get better at", Find out "a question to answer", Decide "a choice to make" — the one the first words
  point to filled (nothing recognised: Work it out; Return takes it), then **Start from scratch**, link-style (New as it
  was: the empty routine and its Plan with the open row focused). **The cards always respond:** with nothing typed they are
  said unavailable (`aria-disabled`, never `disabled`) and a tap focuses the field *from the tap* (so a phone raises its
  keyboard) and says one line, **"Say what you want to do first"**; Start from scratch and Return the same. A start copies its
  template under a name made from what was typed ("Make a zine about my street", "Learn to play piano"), in Edit, in one
  write with one Undo ("Made “X”"); a name in use is refused there ("! A routine already uses that name"), and **every
  refusal is said** in one line under the field (reconnecting, a newer version's data, an answer that could not be kept).
  **Then one question per screen**: the routine's name (dim), the question as the heading, its field (or a follow-up's two
  answers), **Back** (left) · **Skip the rest** (right), and **Continue** (filled, lowest). Continue writes the answer into the
  routine's draft at once, in the person's words (several lines: a list kept in the routine). **Back keeps what was typed on
  every screen**; an answer changed after Back **replaces** what it wrote (the draft goes back to where that answer began,
  and the answers after it are asked afresh — nothing is ever made twice); unchanged, it and every answer after it stand.
  **Back to the first screen takes the routine back whole** (the start's Undo), keeping the words typed. **The review**
  ("So far" as the last screen): the routine's name, "Look it over in Plan, then Save it.", the routine as it stands in
  **plain words** (a name read as "the option", "For each option", no braces, no "gives"), Back, and the filled **Open in
  Plan** — Plan in Edit with the draft unsaved, "Made “X”" with its Undo; Back from that Plan is where New was opened. Skip
  the rest goes to the review; ✕ mid-way keeps what is built (its notice there, with the Undo). Never from the runner; not
  remembered (a question's address, reloaded, opens the routine's Plan). Every start asks; where an
  answer is a list, a plain follow-up may come next — "Is that all of them, or will you find more as you go?" (**That's all** ·
  **I'll find more**: whether the loop keeps its step that adjusts the list), "Try each of these, or pick one now?" (**Try
  each** · **Pick one now**) — its two answers outlined under the question, none filled, no Continue. Under Learn it, an empty
  answer about parts or topics leaves Practise or Study out. Find out's question and Decide's decision are what was typed:
  the steps say "it", and they are never asked when run (Find out's leads go to "Find out more", a copy of the template).
- **The work queue** *(built, P-117; the owner, 2026-11-28: "there's no queue yet" — "Next step of anything", "Field at
  queue's end", "\"Up next\" heading"; "allow for one-off tasks"; "we only queue up only the leafs")*: home's list has the
  heading **Up next**; the **first row not waiting** carries a small **Next** (in words, filled in ink — "Last ran" is
  outlined) and is what the filled button at the bottom does (a run waiting is never next; with every row waiting, the top
  row's Resume as before). **↑ Queue** (the up mark and "Queue") puts the step that would be done next — the **depth-first
  leaf**, into calls and steps broken down — on the queue with its path: on a My routines row's ··· (after Start), Plan's
  routine ··· (read-only, as Copy… and Start over are), a call row's ··· in read-only Plan (the routine it calls — its
  only item there), a library preview (a method: copied with what it calls and queued, one write, one Undo; a name
  already theirs: theirs; not a template, whose Copy… asks a name first) and each part in the tree view (the runner's
  panel and a tile's In any order…). A routine with nothing going gets a **paused run at the end** — no status (it is not
  the run the app is on, and nothing that runs stops) and not touched (no "Last ran"); its row reads its leaf. Pushed again:
  "“X” is already in Up next", nothing written. Each push is said ("Added “X” to Up next") with Undo. **A part pushed is a
  row of its own** (`queued: [{ part, queue }]` on its run): "<part> · at <its leaf>", its path, Resume (taken up there,
  then the runner), Plan, ··· (the moves, **Take off Up next** — only the row: the run and the part stay as they were,
  with Undo); taken up, by any way, its own row goes (the run's row carries it); one ended or no longer in the run's
  blocks is not shown; a `queued` this version cannot read is kept and never written. Rows of parts and runs move
  together (one renumbering, one Undo). The list ends with the **Add to the queue** field ("Add a task"): Return adds a
  **one-off task** — the typed words, belonging to no routine (stored as an unnamed routine with `task: true` and one step
  of those words, and a run of it with no status, at the end: an older build shows it as a row "at <words>" and finishes
  it with its runner's Done). A task's row: its words, **✓ Done** ("Done: “X”", with Undo — not a run's final finish),
  its grip and ··· (the moves, a line, **Edit words** — a sheet with Keep — and **Remove**, red, with Undo). Never on My
  routines; no Resume or Plan. A task next makes the filled button **Done <words>**.
- **My routines** *(built, P-97; route `/go/routines`)*: every named routine that is not removed, **A–Z** by
  letter alone (case and accents never move a name: "apple pie" before "Apply…", "Éclair" with the E's), under
  **letter headings** (a name starting with anything else, "#"). The top is context: **⌂ Home**, the one way out,
  top-left, then the title. **Find** (part of a name or a tag, without case or accents) and the **tags** — every
  one once, A–Z, "#tag" — each a toggle (pressed, never filled) that narrows the list; with two or more chosen a
  routine must carry all of them. A **row**: its colour (a small block), its name and a second line — its tags,
  "gives {a}, {b}", "asks {c}" — and its **···**, an anchored menu: **Start** (for a routine with runs going, one **Resume** for
  each, then **Start new**; none with no steps; unavailable while another run is running) · **Plan** · **Tags…** · **Copy…**
  *(P-98)* · a line · **Remove** (with no run going; the one confirm, "Remove “<name>”?" · "It goes from My
  routines, with its steps." — *P-98:* and, for one used as a step, "“<caller>” uses it as a step; there it will
  read “(removed)”." — then "Removed “<name>”" with Undo, here). Tapping a row opens its Plan, whose way out, top-left in
  Home's place, reads **← My routines** and goes back there. **+ New routine** is the one filled button, lowest
  (New's wizard, *P-118*; its ✕ and its Plan come back here). With no routines: "No routines yet."; with nothing matching: "No
  routines match." and Clear.
- **The library** *(built, P-104 / P-105 / P-106; B-17)*: methods and templates that ship with the app
  (`src/domain/libraryContent.ts`, in the export format, read through the import check; house style and citations:
  `docs/product/library.md`). Never written into the person's data until they **Copy**. On My routines, a tab list
  **Yours | Library** under Find (the chosen one underlined); it opens on Yours, or on Library while Yours is empty.
  Library: rows under headings — the name, then one short line on what it is for beside its signature ("asks
  {material} · gives {faults}"); spoken "<name>, <line>, <signature>, in the library" (or "yours"; "Learn ▢" is
  "Learn blank"). Find with text shows both under "Yours" and "Library" headings (names only). A row opens a
  **preview page** *(P-118: a pushed page, ← Back top-left; was a sheet)* (read-only rows; filled **Copy** — **Copy…** for a
  template, **Open yours** for a name already theirs — pinned lowest). Copy brings what it calls, by name (theirs where they have that name), in one
  write: "Copied “X”" / "… and what it calls", one Undo; it stays on the library. *(F-2)* When it uses a routine of the
  person's own by name, the notice says so: "…, which uses your “Check and mend”" — from Plan's Copy and add too (then
  it is shown, not quiet). A template's **Copy…** *(P-118; was a sheet asking only a name)* goes **through New's wizard on that template's start**:
  that start is the filled card whatever the words point to, and the field starts with the template's own words where it
  has some ("Learn ", "Find out ", "Make "; Make a decision and Work it out as you go: empty) — those words alone are not yet
  something to do; a name in use — *F-2:* or the name of a routine the copy brings with it — "! A routine
  already uses that name", nothing written. *(F-2)* The preview's title is spoken "Learn blank"; its scrolling part is
  "Steps". The tab list moves by ←/→ (one Tab stop, the chosen tab). A for each's own kept list is
  the routine's, never one of its asks. In Plan, only
  when summoned: "@" lists up to three library methods under **Library**, after **Yours**; Add's "a routine" lists
  them under a Library heading; a library row opens the preview with **Copy and add** (*P-118:* its ← Back returns to the picker it came from) (one Plan edit: no notice,
  one Undo in the routine's menu). Return in the field never picks a library row; the runner's giving fields list
  Yours only. A copy is an ordinary routine: no badge, no link back; an app update never changes it.
- **Nothing is created or started without a tap.** Typing starts nothing until a row is chosen
  (Return takes the first row, which is always visible and marked). The app never jumps by itself.
- **The runner is the step, and as many of the next ones as the person pulls into view** *(built; P-96, P-101;
  reworded by P-112 — was "the step and nothing else")*: the top line is the path (the
  level after its parent, "Drawing practice › Sketch", in words, wrapping — not a control), with the
  doors at its right — ❚❚ and Plan ("Plan <routine>" inside a call), each at least 48 px; with too little
  room (200 % text) they go beneath it, at the right. When the step (or the level) is a step broken
  down whose smaller steps give names, the path says **"gives {a}, {b}"** (hoisted). Under it, when any
  are in play, the **values row** — one target per value, "{ } subject: figures in motion", at least
  48 px, wrapping — each opening the **value sheet**: the value in a field, "from <step> · <routine, if
  not this one> · <when>" ("given at <step>" for one given late), the **trace** *(P-101, ruling 7)* —
  routine › step from the run's root to the giving step, each routine's values under it — then "read
  by" the steps that read it, **Keep** filled (a change that replaces or clears the value has an Undo),
  **Close** lowest. *(P-110; was P-101 amendment, ruling 10: a dashed "{ } name: not given yet" for each name a passed
  step gives with no value)* **Nothing stands in for a value not given** — the row lists only the values held at the
  place (the owner: "It should only show the active state of declaration at that point"); a step that reads such a
  name asks for it where it is read. The pause note, if any, under the row.
  *(P-103)* The pause note under the path has its own mark, a note (never ❚❚).
  The step as a fixed, roughly square sticky note, with the values it reads **in place, inverted**.
  Under the note, the step's value fields *(P-101, ruling 7)*: each reads its label and its value — the
  giving step's, **labelled with its name** (it may be left empty; Next moves on), and "asks { } name"
  for a name the step reads that nothing gave — and a tap opens the **entry sheet**, which rises with the
  keyboard: the label, a field that wraps, **Keep** filled (a first value says nothing; replacing or
  clearing one says "Changed / Cleared {name}" with Undo), Close. Then the notice's row, the handle, and
  the moves — Step in · Step out · Next, the filled one, last (**Done** when that press ends the whole
  run). Nothing is planned here. Nothing about repeating is on the surface except one small mark on
  **the last step of a round**. A repeating part comes round again silently; a counted loop ends by
  itself. There is no "one more round".
- **See ahead** *(built; P-112, B-16 "A chunk is chosen while running")*: off by default — the runner is one step,
  with nothing added to it. One toggle, **See ahead** (pressed while on), in the bottom bar's top row at the right of
  the handle, turns it on; it stays on after Next until it is turned off. On, the step and those pulled into view are
  **one condensed sheet** in the note's colour (no big note): a row per step, 16 px words at weight 500, thin rules
  between; a giving step's field on one line, its label then the input (a short placeholder, "optional"; a list opens
  the list editor); a step with insides (a call, a step broken down, a routine held by a value) has P-111's Open /
  Close, and open, its smaller steps are laid out under it, indented — an outline, read and passed over, never edited
  — with fields for what it owes on the smaller step that gives it (a for each inside whose list is given: one per
  item); closed, those fields are on the step. Under the sheet the dashed **then: <next step>** adds the step Next
  would go to, again and again (a turn's end runs into the next turn), and **Fewer** takes the last off. The spacing
  tightens in steps as rows are added (≤ 5 roomy, 6–9 closer, ≥ 10 closest); the text stays 16 px and no target goes
  under 48 px — past that the column scrolls. **Next takes everything in view as done**: one move, with what was typed,
  to the step after the last one shown; over more than one step it is said ("Took 3 steps as done") with one Undo (it
  is a skip); the chunk then resets to one step. Step in still steps into the first step in view. What a passed chunk
  gave stays (the place is below it). Nothing is stored: what is typed is held until Next; a move leaves one
  step in view (Undo of a Next brings back the steps in view as they were, with what was typed). *(F-1, final review: typed
  words vanished on Pause)* The view and what was typed are kept for the session, per run and per place — across Pause,
  Plan, home and a move elsewhere: back at that place, See ahead is on and the words are where they were typed. A
  reload turns the view off. A screen reader hears how many steps are in view as it changes.
- **The note always fits**, keyboard up included: the type steps down first, then the note shrinks
  to the space. Words too long for it scroll inside it and Plan carries a quiet mark (breaking a
  step down is planning).
- **The person's words are never clipped, counted or warned about.**
- **The pull-up panel** *(built)*: swiping up on the runner or tapping the note. It holds where you
  are in this run (the round, "Last step of the round", "then: <next step>", values in place), *(P-109)* the
  routine's Places and an "Open <host>" row per address typed (see **Places**), and the
  actions that move you without planning: Back to <step>, Jump to…, and *(P-101 amendment)* **Start
  <level> over** (inside a call or a breakdown) and **Start <routine> over** — each asked first. *(P-101:
  Finish <level> now is gone — Step out.)*
- **Jump to…** *(built)* sets the run to where the person really is: the start of any level they are
  in (round one), or a particular step (the round is kept). The app never suggests you are behind.
- **Edit, then Save or Cancel** *(built, P-115; the owner 2026-11-28: "Edit, then Save/Cancel", "Kept as a draft")*:
  **Plan opens read-only** — the routine as saved: no grips, no Add row, no step ···, no Repeat from here moves, a call's
  inputs as words; disclosure, a row's own view (`?at=`), its places (open) and the routine's ··· (Places…, Copy…, Start
  over) work. **Edit**, the left side door (where Plan's other way of being is reached, as My routines is on home; the
  band stays the way out and the word), starts a **draft** of the routine; the focus goes to the heading (the open row,
  with nothing to stand on) and "Editing <name>" is said. In Edit every Plan change
  goes into the draft (Plan shows it; a routine used as a step changed inside it, and a breakdown made, are the draft's
  too) with Plan's usual Undo, which goes back through the draft step by step. The filled button is **Save** (in Resume /
  Start's place: nothing runs from a half-made change); **Cancel** takes Edit's place, red once the draft holds a
  change. Save writes the draft as one change — "Saved “<name>”", one Undo (which brings the draft back); Cancel with
  changes says "Discarded changes to “<name>”" with an Undo; with none, either just ends Edit. The focus goes back to
  Edit. **+ New opens straight into Edit.** Leaving keeps the draft: it is **stored on the routine** (`draft`: the edits
  in order with the ids they made, and each routine it changed as saved then), so a reload, the journal, export, import
  and hand-over keep it, and Plan reopens in Edit with it. **A run and home read the saved routine** until Save (values,
  P-110's rules and running runs too). A routine the draft changed that was **changed elsewhere** since (another tab, a
  run's kept list, My routines' Tags…) makes Save ask — "“<name>” was changed elsewhere" · "Saving puts your changes over
  it as it is now." · Cancel (filled) · **Save anyway** (red), which replays the draft's edits over what is saved now (the
  other change stays wherever the draft did not change the same thing; one Undo); an edit that can no longer be made
  there refuses the Save, in words. Removing the routine is not a draft's (asked, then at once). Old data has no draft;
  a draft in a later version's shape is kept, never written over, and Plan says so with no Edit. An older build reads the
  saved routine and keeps the field. (B-19's composer ends here: it opens the routine in Edit with its draft.)
- **Plan is the sequence, and looks nothing like the runner** *(built; B-12 frames v1, v2, v4, v5,
  v8; P-90; P-96; P-101)*: a light band pinned at the top with the word PLAN and **⌂ Home** at its right
  edge — one fixed place on every Plan screen *(P-101, ruling 2; P-103: the band's left edge, before PLAN)*; the routine's name as the heading
  (from inside a call, the innermost routine's Plan, HERE in it); "at <step>"; the steps as outlined
  rows, the one you were on marked **HERE** (the white outline means HERE and nothing else); "Repeat
  from here" as a row of its own with visible Move up / Move down and its menu (until I'm done or a
  number; remove it); an "Add a step" row, which **wraps and grows** so the whole step shows while it is
  typed *(P-101; P-103: the field has the row's whole width, and its Insert and Add sit below it, so it is never
  squeezed or clipped)*. A routine used as a step opens and closes by a chevron, › shut and ⌄ open *(P-103; was
  ▤, which stays the routine's mark)*; *(P-111, the owner: "Opens its own view")* **a step broken down and a for each
  open as a view of their own**: their row is shut, its chevron (› "Open <words>", the control P-112 uses for a step
  with insides) or a tap on its words opens Plan at that row (`?at=<row>`, pushed: the browser's Back comes back) — its
  words as the heading (focused), above it the **path back** one up ("← <the view it is in>", "Back to …"; the focus
  returns to the row), its own steps, and its own **Add a step** (with A routine, For each…, "@" and "{"), which adds
  after its last step; its ··· holds Undo, Edit (a step broken down) and Remove. While its first smaller steps are
  typed (Break it down, Add a step inside) they show in place. Plan opened with a run, with no `?at=`, opens where the
  run is — the innermost such row it is in (HERE among its rows), chosen on arriving; `?at=top` is the routine's own
  steps. A routine used as a step stays a call: it opens in place, and Open is its own Plan; "Repeat from here" is marked ↻ *(P-103; was ⇄, which means swap)*. Every step row that can move has a **grip** at its left edge *(P-95)* ("Reorder
  <words>", a full target): dragged by touch or mouse the row stays in place, dashed, and a line shows
  where it will go (past an open routine: after its last step); nothing moves until it is let go, so
  nothing is covered and nothing reflows with animation (Reduce Motion or not). Let go, it is one move
  of as many rows as it crossed — "Repeat from here" counts as one and is passed alone — with one Undo.
  Pressed, the grip opens its own menu, Move up · Move down (P-102 audit). In a window under 340 px wide (a 320 px phone, or large text)
  there is no grip — the words keep the room. *(P-102)* **Every ··· in Plan opens a small menu anchored
  to its button** (owner: "A (...) usually brings up a menu not a drawer"): under it, or over it when
  there is no room beneath, never off-screen (under 360 px it spans the width, still at its row); the
  screen is only lightly dimmed; a tap outside, Esc, Tab and Back close it; focus goes to its first item
  (↑/↓ between items) and back to the button; rows ≥ 48 px. A step's menu reads **Edit · Add a step after ·
  Break it down** (not on a step that gives a name) **· Gives…** *(P-96)* **·** a line **· Remove** (red,
  last); a wait from an earlier build has **Make it a step** in Gives…' place; a routine used as a step
  *(P-98)*, **Open** (its Plan) · **Edit inputs** · Add a step after · Remove. *(P-98)* The "Add a step" row has
  **A routine** beneath its field (not while there is almost no room: the keyboard up, large text), *(P-118: a
  full-screen picker — ✕ Close top-left, always in view; **Find**; **Yours** | **Library** headings; was a sheet whose
  Close sat off-screen)* the
  person's routines, A–Z with what each asks and gives *(P-108: after the names given above, each a routine row
  `▤ {name}`)* — and *(P-107)* **For each…** beside it *(P-108: always; was once the routine gives a name)* (see **For
  each**); and **"@"** at a word's start there lists the routines
  that match after the names — only when summoned; typed words alone list none. *(P-110, the owner's "@Document
  Iteration")* After "@" the list **stays open across spaces** while what is typed still matches a routine's name;
  a step added whose words are exactly **"@<routine name>"** (case and spacing aside — from Add a step, Add a step
  after, inside a for each, with the list open or put away) **is a call to it**; "@" works **while changing a step's
  words** too (a plain step that gives nothing): a routine chosen there makes the step a call to it — other words
  typed stay as the step's, with the call right after it — one edit, one Undo; a refusal (a removed routine) is said in words.
  A step stored as the words "@<routine name>" is **offered, never made**, a call: its ··· has **Make it a call**
  ("Make it a call to <name>") after Edit, one edit with its Undo (*P-113:* for the routine itself, or one that uses
  it, too). Its placeholder is one string *(F-2: while the empty field has the focus, one line under it, "Type @ for a
  routine, { for a value")*. **Move up / Move down are not on the step menu** where there is a grip: the grip,
  pressed, opens its own small menu, **Move up · Move down** (each unavailable at its end) — the way to
  reorder without a drag *(P-102 audit: nothing by gesture alone)*; under 340 px, with no grip, they are on
  the step menu, before the line. They are also a row's screen-reader actions (on its ···) and, on the web,
  **Alt+↑ / Alt+↓** while the focus is in the row (`aria-keyshortcuts` says so) — one press, one place, one
  Undo — and words are typed in place. Every menu ends with a **Close** for screen readers (not drawn) and
  closes on VoiceOver's escape; the browser's Back closes only what is open, never the screen beneath. *(P-96)* A step that gives a name says "gives {name}"
  under its words; *(P-101, ruling 7)* a step broken down whose smaller steps give names says "gives {a},
  {b}" (hoisted). *(P-103)* Removing a routine (its ···, with no run going) asks first, with the one confirm
  ("Remove “<name>”?" · "It goes from My routines, with its steps." — *P-97; was "from home"*), then the screen
  Plan was opened from (home, or My routines) with "Removed “<name>”" and Undo.
  Removing the last row that uses a routine with no tile gives that routine its stored `home` mark, in the same
  write (one Undo takes both back) — *(P-97)* it is on My routines anyway, as every named routine is: nothing is
  left that cannot be reached. A `{name}` in any step's words is shown as a chip — *(P-101 amendment, ruling 11)* a
  dashed **"asks {name}"** when no step in this Plan gives it (it asks when run). While words are typed
  (a step's, a step added after or into a row, "Add a step"), a **bar above the keyboard** offers the
  names given above where they will stand, in that routine only, and *(P-101, ruling 8)* a **"{ }
  Insert"** button beside the field opens them (the first name has the focus); a tap puts `{name}` at the
  caret, *(P-103)* with a space after it, and the field keeps the focus. *(P-103, the owner typed "@{concerns}")*
  Typing **"@" or "{"** at a word's start opens the names, as @ does in Notion and Slack: the bar shows the names
  matching what is typed after it *(P-111: the one typed exactly first, then those it begins, then those that hold it;
  same-named routines resolve oldest first, as words typed whole do; a step's words opened unchanged are no pick — Return
  takes one only once chosen or once something new is typed)*; ↑/↓ choose one (typing part of a name chooses the first match), and Return or
  a tap puts it in place of what was typed from the "@"/"{". With none chosen, Return does its usual job. Esc, the
  caret moving away, or any character that is not part of a name closes it and the words stay ("me@co", "json {"
  and braces typed by hand are just words). A name put in after a word gets a space before it too. From the keyboard, Alt+↓ in the field goes to the names (each a
  button, "Insert {name}"; ←/→ between them; Return inserts and goes back to the field; Esc goes back
  without inserting); typing the braces works anywhere. One press moves one row: next to "Repeat from
  here" a step passes it and nothing else moves. The routine's own menu holds **Undo <edit>** (the last
  Plan edit's, while it is the last action), its name, Tags…, **Places…** *(P-109)*, **Copy…** *(P-98)*, **Start over** (with a run), adding "Repeat from
  here", and — with no run going — Remove *(P-96: no "Ends here")*. **Removing a step that gives a name
  other steps read** *(P-101 amendment, ruling 11)* asks first, naming them — "Remove “<step>”? It gives
  {name}, which N steps read. They'll ask for it when run." — *(P-103: the one confirm, Cancel filled and Remove
  in red; was a sheet with Remove filled)*; afterwards their chips
  are dashed "asks {name}" until Gives… on another step gives it again; one Undo restores the step and
  its gives; no reader's words change. A routine used as a step is a row that opens; what is changed
  inside it changes that routine. **Every change changes the routine** *(P-115: at Save — made in Edit, into its
  draft)* — with no notice *(P-101, ruling
  6)*, its Undo in the routine's menu until the next action — and repairs any run it touches: removing
  the HERE step puts HERE on the next step, else the one before, else at the edge — a run is never ended
  by an edit. *(P-110)* **Plan of a run shows the values held at its place** in the steps' words, in place of
  `{name}` (inverted, as on the runner; the row's name says the words as shown), and in "at <step>" and **Resume at
  <step>**; a name not given there stays as written (its chip). A routine's Plan with no run shows the words as
  written. The ONE filled button is **Resume at <step>**, which goes back exactly where you were
  (Start for a routine with no run, once it has a step); with nothing forward there is none. Nothing in
  Plan says Next. Home from Plan changes nothing: the run is paused, and its tile says so. A screen
  reader hears "Plan: <routine>" on arriving (focus on the heading) and "Running: <step>" on returning
  (focus on the note).
- **The edge** *(P-96, ruling 7; was: the edge is Plan's)*: Next on the last step, with nothing
  defined next, reads **Done** and ends the run (home; *P-102:* final, × only) — open goal or not, a wait step
  included (Done, not "It's happened", when the press ends the run); it never opens
  Plan and never shows a blank note. Plan is reached only by its own door (the runner's Plan). A run
  left at the edge by an earlier build opens in Plan — "nothing next yet", the open row
  focused, no filled button — with **Done** as the right side door, beside Home, never in Home's
  place. A step added there is the routine's and is where the run stands.
- **See it all and the plain routine editor are gone** *(P-90)*: both are Plan now (their old
  addresses land there). The break-down sheet, the runner's blank "next small step" note and the
  Keep sheet are gone with them.
- **Not built in Plan yet** (B-12, each needs its own item): declaring a routine where you stand
  ("Make a routine from here…"), "Also in" for a routine used elsewhere, more than
  one Undo, adding "Repeat from here" to a routine nested as a step from its
  parent's Plan.
- **Designed, not built yet:** *(Your routines is built as My routines, P-97.)* Looking back (the list of a routine's ended runs and a run's
  record view; **what is kept is built**, see *A run's record*, below it in **Several runs of one routine**; the owner ruled for a record per ended run, "a set, not a log": words and dates, no
  counts, no totals), the Map of a tile's contents, the leaving ask for things still waited on ("Still waiting" /
  "Let it go"), "Stop waiting for this". **Erase everything is not built and not decided** as an
  item; build none of these without their roadmap item.

## Rules
- **Minimalism (owner).** The app should communicate itself. Use an icon only where it is
  conventional and unambiguous; otherwise the word. Words are for form labels, button labels that
  need them, and the person's own text. **No large text in the main loop** (home, Plan, the runner,
  their sheets): no paragraphs, preamble or disclaimers. **Short text is welcome where it helps** —
  a placeholder, a label or one line saying what a field accepts, what a control is for, or how a
  thing works (owner, 2026-11-28: "It's OK if it explains how the app works. It's just not huge
  paragraphs"). Longer explanations belong off the main loop, in Settings, where they have room.
- **Borrow established conventions** from adjacent productivity apps for layout, spacing, icon and
  settings placement and component choice, so the app meets expectations before it asks anyone to
  learn.
- **Safeguards.** *(P-115, the owner 2026-11-28: "there's no confirmation or save step … like drag a step out of
  place" — "Edit, then Save/Cancel")* **Plan edits are made in Edit and kept only by Save**: Plan opens read-only; every
  edit in Edit goes into a draft, each with its Undo inside the draft (step by step); **Save** makes the draft the
  routine's in one change, with one Undo; **Cancel** throws the draft away — with changes in it, at once, in red, with an
  Undo (no confirm). Everything else that loses or reshapes something gets an **Undo and no confirm**: New, Jump to (it can leave levels
  and reset the round), Step out, Start over *(asked first — P-101 amendment, the owner's ruling)*, a value replaced or cleared
  — from the value sheet, or from a step's own field's entry sheet *(P-101)* — *(F-3, the owner 2026-11-28: "Keeps across
  rounds" — Back never clears, across a round too; was: Back to across a round said "Cleared {name}")* any move that
  clears values given at or below where it lands — Jump to, Start over *(P-110)*, this-run changes folded (by whatever verb folds them). Giving a value for the
  first time leaves no notice. An Undo puts values back name by name: it never drops a value typed
  after the action it undoes.
  *(P-102, the owner: "You should not undo a 'Done'")* **Finishing a run** (Done, or the last Next) is the
  exception: it is final — its notice has no Undo, only ×.
  Moving through a run — Start, Next, Step in, Back to, Pause, Resume, Plan, "It's happened" — has no
  Undo and no notice (P-95; the owner: "Why would I want to undo an
  execution of a stack"). A confirm appears only when
  an action reaches beyond what is on screen (other routines, open runs, all data), and every Remove
  names its reach — *(P-101 amendment, the owner's rulings)* and for Start over (a confirm, Cancel
  filled) and for removing a giving step that other steps read (naming them). *(P-103)* Removing a routine and
  ending a paused run from its tile ask first too. **Every destructive confirm is one dialog** *(P-103, modelled
  on the import preview)*: a centred alert, a question as its title, the consequence in one line, Cancel (filled,
  first, with the focus) and the destructive verb in red — never the filled paper button; Tab stays inside it;
  Esc, Back and the scrim cancel.
- **An ask and a confirm are different** (§9b). In an **ask** every choice goes forward and the
  filled one carries on. In a **confirm**, Cancel is filled (stopping, removing everywhere).
- **The filled button is the safe or forward choice**, one per screen or sheet. **Red and "!" only
  for errors and the irreversible.**
- **One vocabulary, and one wording and one mark per meaning.** A mark never means two things (now,
  repeats, routine, wait, forward, fold, more, pause each have their own; *P-109:* the link — two chain links — is
  Places' and an "Open <host>" row's alone).
- **Nothing is counted against you.** No streaks, deadlines, notifications or tallies of what you
  did; nothing shows how much is left; no timers. A repeat number you set and the round you are on
  are context, **shown only in the panel**. Counts appear otherwise only in the import preview.
  "Since" is in words (a day's name or a date), never a running count.
- **Acting.** Fixed places for the runner's buttons. The level is in words, never colour alone.
  Nothing by gesture alone: every drag, swipe and long-press has a visible control.
- **Errors** *(P-103)*: in the error colour with "!", as an alert, next to what they are about (Settings: a
  file that can't be imported, under Import).
- **The update banner** *(P-103)*: a strip at the top in the app's dark look; every screen starts below it, so
  it never covers a control.
- **Jump to…** *(P-103)*: its rows are a radio group — ↑/↓ (and ←/→) move to the next row and choose it.
- **The working name** *(P-103, the owner: "A neutral placeholder")*: the page title, the install name and the
  manifest say **Routines**; an export is `routines-backup-<date>.json`, and the device's daily backups (iOS/Android) `routines-<date>.json`
  (older `wanderment-<date>.json` files still count among the last 7 days). The storage keys, the database, the
  base path `/wanderment/` and the backup's type field keep their old name (stored-data identifiers), and older
  backups and file names still import. Settings says "Earlier data from the previous app is kept in your backup files."
- **Accessibility.** Targets ≥ 48 px; body text ≥ 16 px; layouts reflow at 200 % text and with the
  keyboard up; screen titles are headings; icon-only and repeated buttons have full spoken names
  ("Resume Apply to Acme"); focus has its own ring and is moved sensibly after Next, Done, Undo and
  a sheet closing; an error never dims the words it is about. Under Reduce Motion every change is
  instant.
- **The data stays on the device.** There is no account and no server. **Export** writes everything
  to a file and **Import** reads one back, with a preview, replace only. Settings (built) holds
  them, with where the data lives and the version.
- **Stored data is never deleted or converted to fit a design.** New kinds of record are added;
  old ones are kept (see *Before*).

## The look
Dark. Pixel accents with a programmatic feel: a pixel font for screen titles only, chunky blocks,
hard shadows. The person's words are in a clean sans face (IBM Plex Sans; the owner may overrule the
font — B-11 §10). A routine's colour is the colour of its tile and its note. *(P-102)* A ··· (Plan's, and a
home tile's) opens a small menu anchored to it; pickers and forms
(Gives…, the value and entry sheets, Pause) are bottom sheets; a notice with Undo follows what loses or reshapes something (see Safeguards); a centred dialog appears only when an
action reaches beyond the screen. *(P-118: New is no longer a sheet — see below.)*

**Which container each surface uses, and why** *(P-118; the owner 2026-11-28: "drawers instead of, like, dialogues or
whole page pop-ups … needs to be assessed for UI best practices"; the audit `.polish/product/ui-containers-audit.md`, from
Apple's HIG, Material 3 and NN/g)*. The test: **a short task about something already on screen is a sheet; a flow, a
destination or a long pick is a whole page; a decision that reaches beyond the screen is a centred dialog; actions about
one control are its anchored menu.** Never a modal on a modal.
- **Full-screen step wizard** — **New** (and a template's Copy…): a multistep flow with the keyboard up; one step per
  screen, a progress cue, Back that keeps answers, a clear exit (✕), a review at the end (HIG Modality: full screen for
  multistep tasks; M3 full-screen dialogs; NN/g Wizards).
- **Full-screen picker** (✕ Close top-left, always in view) — **Add a routine** (Plan's "A routine"): a long, searchable
  list is not a short task, and its Close must never sit off-screen (HIG Sheets; NN/g bottom sheets).
- **Pushed page** (← Back top-left, the browser's Back closes it) — **the library preview** (content to read and judge, with
  one primary action pinned lowest), **Places** (a list to add to, change, reorder and remove: a destination, and its row
  menus must not stack on a sheet), and as before **Plan**, **My routines**, **Settings**, **Jump to…**.
- **Bottom sheet** — Gives…, the value sheet, the entry sheet, the list sheet, For each…, Tags, Copy… (own routine), the
  pause note, In any order (a tile's), Edit words, the bind / Inputs of / owed sheets: short, scoped tasks about what is on
  screen (HIG Sheets; M3 bottom sheets).
- **Persistent bottom panel** — the runner's pull-up panel: supplementary, beside the note (M3 standard bottom sheet).
- **Centred dialog** — the confirms (Remove a routine, End this run, Start over, Save over a change made elsewhere).
- **Anchored menu** — every ···.

## One copy at a time (web, P-29)
- A page holds the data only while it's visible. A page that doesn't hold it (coming back to a tab,
  reconnecting, or waiting for another copy) **can't change it**: changes are refused with one quiet
  notice. One pressed verb (Next, Done, Pause, Resume, Step in, Plan) is kept and applied once the
  data is back, only if the run is unchanged. Typed text stays in its field and is never dropped.
  A run's screens follow the data: Plan pressed in one tab puts the other tab's runner in Plan when
  it takes the data back, and Resume the other way round.
- The app's own states stay: opening, can't open the data (with a download of this browser's local
  copy), another tab took over, reconnecting, a new version is ready, saved by a newer version.
- Known edge cases (accepted):
  - Desktop, two visible windows: reloading (or updating) the window in use while the other is waiting
    hands the data to that window; the reloaded one waits, saying so, until the other is in the
    background or closed.
  - A first launch whose open keeps failing with WebKit's bare "The object is in an invalid state."
    waits, telling the person another copy may be open, and never falls back to local storage: falling
    back over files another copy holds could fork the data. If WebKit uses that text for another reason,
    the advice is wrong until the WebKit lane (P-05) shows it.

## Before
Until 2026-11-25 this repository held Wanderment: a night-sky themed log in which a person wrote one
line about something they did, attached it to "wanders" (ongoing pursuits) and "whys", and saw lines
and stars on a live map. The owner retired it ("get rid of the old app entirely. Retired.") and its
screens and routes are removed. **Its data is kept**: wanders and activities stay in storage, in
every export and through import, and are not shown anywhere yet (B-11 places them in Looking back,
which is not built). **Its rules no longer apply** — "capture is sacred", the composer, the sky, the
sheet, heat and the rest are history, readable in this file's git log and in briefs B-01 to B-10.
