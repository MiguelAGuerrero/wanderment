# Roadmap

A living roadmap with two lanes (owner, 2026-11-22), each owned by a skill that runs only when
you start it:
- **Grow** — items tagged `[feature]`, from your ideas and approved briefs. `/product`
  (`.claude/skills/product/`) builds them, a visible slice per cycle, and asks you about big ones.
- **Refine** — every other item: making existing features feel right (similar apps' UI/UX
  conventions, quality of life, edge cases, accessibility). `/polish` (`.claude/skills/polish/`)
  benchmarks a feature area, turns the gaps into items here, and builds them in small audited
  batches. Reliability and data issues (the **Fix** lane) go first, at full rigor, in either.

You steer both by editing this file and by telling `/product` how you use the app.

## How this file works

- **Inbox** — drop anything here, in any form: an annoyance, a bug, an idea, a screenshot path.
  Each `/polish` run triages the Inbox first: it turns entries into items below, or asks you.
- **Now** — the next candidates, in priority order. Reorder freely; `/product` takes the top
  `[feature]` items, `/polish` the top others.
- **Next / Later** — queued, roughly ordered.
- **Decisions needed 🙋** — things only you can decide. Items that depend on one wait for it.
- Each item has an id (`P-##`), a *status* (`todo` · `in-progress` · `blocked` · `done`), a one-line
  *why*, *done when* criteria (required for Now), a size (S/M/L) and tags:
  `[data]` storage/backup/undo (always audited, needs migration tests) · `[capture]` the log box ·
  `[ux]` · `[a11y]` · `[perf]` · `[platform]` · `[native]` (needs a device build to verify) ·
  `[feature]` (new capability, usually a slice of a brief in `docs/product/briefs/`).
- `node scripts/polish/roadmap-lint.mjs` checks this format (it also runs in `scripts/polish/verify.sh`
  and in CI). Finished items leave Now/Next for the Done log, as one line:
  `- YYYY-MM-DD · P-01, P-02 — what changed · evidence: <tests/specs/screenshots> · audit: N reported · N reproduced · N fixed · N deferred · <commit>`
- Rules every item must respect: [`DESIGN.md`](DESIGN.md) — especially the *never* list (streaks,
  deadlines, notifications, tallies of what you did, anything that shows how much is left, anything
  created without a tap) and "no instructional or explanatory text".
- **The app changed on 2026-11-25** (P-89): the old app is retired and the repository now holds the
  runbook app designed in `docs/product/briefs/B-11-context-stacks.md`. Items that only concerned the
  old app were closed as superseded then, not done: the old home's cost with a large history, kinds
  and constellations, step stacks, camp, desire paths, the B-07 cleanup, screens without explanations,
  naming copy, the thread page at 200 %, the exact `@` match, live animation, the first-step question,
  find in the graph, the log box's finds, backdating, and search that shows why it matched.

## Inbox

- Runner at 195×422 inside a call: the column has almost no height and value fields are covered (P-113 build notes; go-a11y keeps ❚❚ and Plan in view).

## Now

### P-118 New as a full-screen step wizard; full pages for the routine picker, library preview and Places `[ux]` `[a11y]` M
*Status:* todo
*Why:* owner, 2026-11-28: "none of the composer buttons work … I actually thought like a step wizard of
sorts … drawers instead of … dialogues or whole page pop-ups"; answered "Yes, build the wizard", "Plain
dots", and the three full pages. Audit: `.polish/product/ui-containers-audit.md`.
*Done when:* New is a full-screen step wizard: a top bar with ✕, "New routine" and plain dots; the first
screen asks "What do you want to do?" with the five starts as full-width cards that always respond (a tap
with nothing typed focuses the field from the tap and says so in one line); one question per screen with
Back, Continue and Skip the rest; a review screen with "Open in Plan" (into the draft, as now); browser
Back steps back through the questions. "A routine" is a full-screen picker with its close in view; the
library preview is a pushed page and a template's Copy… goes through the wizard; Places is a pushed page.
An iPhone-with-touch Playwright project covers the wizard, including a tap on an empty field. DESIGN.md
says which container each surface uses and why.

### P-91 Erase everything `[data]` `[feature]` S
*Status:* todo
*Why:* B-11 lists Erase in Settings, but it has never existed; split out of P-89 as a new destructive
feature.
*Done when:* Settings offers Erase everything behind a confirm that offers Export first, with Cancel as
the filled button; it clears every collection through the journal and survives a reload; whether the
five frozen settings flags reset is decided; tests through the real persistence module.

### P-92 The app's own states in the new look `[ux]` `[a11y]` S
*Status:* todo
*Why:* after the old app's retirement (P-89 audit) the opening, blocked-storage and waiting screens are
still light, with 44 px targets and 13–15 px text, against DESIGN.md's ≥ 48 px and ≥ 16 px.
*Done when:* those screens and the update banner use the new look and meet the size rules; their specs
assert 48; nothing about their behaviour changes.

### P-87 The new app's first slice, after its panel `[ux]` `[a11y]` M
*Status:* todo
*Why:* the persona panel on the built slice (`.polish/product/panel-P-86-{1,2}.md`, from screenshots) and
the audit's deferred notes. All six personas read the edge of a goal as a stall: an empty note, two
dimmed buttons, and Done — the only way out — the smallest control on screen. Dimmed Resume / Start on
home while something runs read as dead buttons. The Keep sheet shows no way to decline. At 200 % text the
context line truncates to "Appl…", losing the wider context. Nothing has been checked on a real phone
or with a screen reader.
*Done when:* at the edge, the forward slot reads Done while the note is empty and Next once it has words
(the three places never move); on home while a run is running the other tiles carry no dead buttons
(tapping one offers to pause the running run first, or their buttons are absent); the Keep sheet has a
visible "Not now"; the "Stop <name>?" confirm uses one verb; the context line wraps at large text and
never truncates the level you are in; a wrapping notice never moves the note; since-when is consistent
("since Tuesday" within a week, otherwise a date); one real pass on a phone (keyboard up, large text)
and with a screen reader, its findings fixed or filed; e2e for each.

### P-05 Prove it in Safari and Firefox `[platform]` M
*Status:* todo
*Why:* storage relies on expo-sqlite's async API working without COOP/COEP and on OPFS; that's only
verified in Chromium. Installed-on-iPhone use means Safari is the main browser.
*Done when:* CI runs the e2e suite on WebKit and Firefox too (or a documented subset where a browser
genuinely lacks a feature); any browser that can't run SQLite lands in the fallback path, tested.

## Next

### P-45 Import odds and ends `[data]` S
*Status:* todo
*Why:* P-04 audit, deferred: F14 a backup with five declared whys imports as five (DESIGN.md: at most
three); F12 the preview's date range trusts any parseable date (1999–2031) and calls version 1.5
"newer"; F15 "Lately: weave; weave" when a doing-log and a to-only log name the same wander.
*Done when:* importing more than three declared whys keeps the three most recently declared and says
so in the preview; implausible dates are left out of the range; non-integer versions are refused as
not a backup; "Lately" names a wander once; unit tests.

### P-39 Import keeps a snapshot one Undo restores `[data]` M
*Status:* todo
*Why:* P-04's third part (owner, 2026-11-22: next batch). Undo is memory-only and field-wise, and the
native dated backup is overwritten the same day, so nothing protects you from a wrong import.
*Done when:* the data from before an import is committed as one snapshot (SQLite settings row, by the
page that holds the data) before the swap; the toast's Undo and a Settings "Restore what you had
before the import" line (surviving reload, until the next import or dismissed) restore it exactly,
through the gated and journaled path; a crash between snapshot and swap leaves data intact;
persistence tests for reload, crash, second page and the local-storage fallback.

### P-32 Take-back conflicts and leftovers `[data]` `[platform]` S
*Status:* todo
*Why:* P-29 audit 4 (shipped with these open; each needs another page's unusual failure plus a
conflicting edit, and none loses typed text): F1 a set-aside journal's own edits win over another
page's later delete/edit of the same record; F2 an old identical `journal-failed-*` entry triggers
a rebase, and those entries are never pruned; F4 the "couldn't be saved" banner stays after a journal
replay heals; F5 three surviving mutants (journal read-back, settings rebase, `syncField` own-save);
F6 stale step in the D4 details line; F8 a remembered Return across Reload could log twice.
*Done when:* own upserts apply only to records unchanged on disk since the base (tested with a
delete and an edit from the other page); set-aside entries are matched by id, not text, and pruned
after replay; the banner clears when the journal lands; each mutant is killed; tests for F6/F8.

### P-31 A cold start that can't open keeps trying `[data]` `[platform]` S
*Status:* todo
*Why:* P-29 audit 3 (U1): when the browser has used SQLite before and an open fails for a reason
other than "held elsewhere", the cold-start screen is a dead end ("Reload to try again") and Reload
lands on it again. Deferred from P-29 because it reverses three Part A tests on main.
*Done when:* on web, that case shows the waiting screen and retries with backoff (native unchanged);
the three Part A assertions are updated with the reason; the remembered Return and draft survive;
persistence + e2e tests. Patch ready: session scratchpad `U1-cold-start-retry.patch`.

### P-27 The toast speaks on iOS `[a11y]` `[native]` S
*Status:* todo
*Why:* audit of P-13/P-24 (F9): the toast relies on `accessibilityLiveRegion`, which is Android-only;
on iOS VoiceOver neither "Logged" nor the bridge question is announced (the "Logged" gap predates it).
*Done when:* the toast announces message + detail once via `AccessibilityInfo.announceForAccessibility`
off-web (no double announce on Android); unit test of the platform branch; checked on a device when
D-3 allows.

### P-22 Honest "kept" wording per platform `[ux]` S
*Status:* todo
*Why:* audit B (finding 10): Settings says an installed app's data is kept even when the browser
hasn't promised it, hides the ask button there, and shows the iOS-only "Share → Add to Home Screen"
on desktop and Android. The warning also shows when there's nothing saved yet.
*Done when:* the install hint names the platform's own way (or none); "installed" never claims what
`persisted()` denies; no warning on an empty install; e2e per stubbed platform.

### P-06 Dark mode `[ux]` `[a11y]` M — needs 🙋 D-2
*Status:* blocked
*Why:* `app.json` says `userInterfaceStyle: automatic`, but every colour is fixed light.
*Done when:* colours come from theme tokens for both schemes; contrast ≥ 4.5:1 for text (checked);
warmth shading, graph and toasts work in both; status bar and splash follow; screenshots of every
screen in both schemes.

### P-07 A face for the app: icon, splash, favicon `[platform]` S — needs 🙋 D-1
*Status:* blocked
*Why:* the icon is still Expo's placeholder, and the splash and Android icon use Expo blue (#208AEF),
which clashes with the app's warm palette.

### P-08 Focus and titles on navigation (web) `[a11y]` S
*Status:* todo
*Why:* after moving between screens, keyboard and screen-reader focus stays where it was, and the
browser tab title never changes.
*Done when:* each screen sets a document title and moves focus to its heading on navigation; e2e
checks focus after opening a thread, details and search.

### P-10 Long, odd and many `[ux]` M
*Status:* todo
*Why:* untested at the extremes: 80-character thread names, 500-character activities, emoji, RTL
text, 50 threads on Home, a thread with 1,000 steps.
*Done when:* every screen and the graph wrap/truncate sensibly (screenshots at 390 px and 200 % zoom);
the thread page paginates long histories; nothing overflows sideways.

### P-11 Native crash safety `[data]` `[native]` M
*Status:* todo
*Why:* on iOS/Android there is no write-ahead journal like on web, so a crash mid-save can lose the
last change.
*Done when:* native writes are journalled synchronously (e.g. expo-sqlite's sync key-value store) and
replayed on start; covered by the persistence tests with a native-flavoured mock.

## Later

- **Real-device accessibility pass** — VoiceOver, TalkBack, largest Dynamic Type, Reduce Motion, on
  a development build. `[a11y]` `[native]` — needs 🙋 D-3
- **Old-version tabs** — once the first release can't still be open anywhere, retire the legacy
  listener and its notice. `[data]`
- From the original list: share-in from other apps, home-screen widget, opt-in "On this day",
  photo evidence + per-thread gallery. Each needs a product decision before it's queued.

## Decisions needed 🙋

- **D-1 Brand** — an icon/artwork you like, or a direction ("warm, hand-drawn thread", "minimal
  monogram"…) for P-07.
- **D-2 Dark palette** — approve a proposed dark palette (the skill will bring options) for P-06.
- **D-4 Start from what it's for** — build [B-01](product/briefs/B-01-start-from-what-its-for.md)
  slices 2–4 (declared "what it's for" threads that seed Home, a compact live graph at the top of
  Home that grows as you declare and log — gentle animation, off under Reduce Motion — and an optional
  first step), and change the Home/"declared up front" wording in DESIGN.md / STRATEGY.md / README?
  Recommended: **go**.
  **Answered 2026-11-21: go, with the live graph earlier; philosophy wording accepted as written.**
  → P-13, P-14 (Now), P-15–P-18 (Next). B-01 is `building`.
- **D-5 Chains of intention** — build [B-02](product/briefs/B-02-chains-of-intention.md): one staged
  next step that can take a smaller step "on top" (the old one becomes its why), forming chains of
  intention; steps can be promoted to threads. Reverses the roadmap's cut of hidden "then" pieces, so
  the rules would be refined. Recommended: decided after the persona panel.
  **Answered 2026-11-21: go with model A; only the top step is loggable.** → P-19, P-20, P-21 (Next,
  after B-01's slices). B-02 is `building`. Also decided: no "Show graph on Home" setting for now
  (B-01 panel option).
- **D-6 The log box also finds** — build [B-03](product/briefs/B-03-log-field-finds.md): as you
  type on Home, up to 3 quiet chips show matching whys, threads, staged steps and past activities
  (whole line, in words, no dates); a tap focuses it in the live graph, with a "Showing … · Show all"
  caption; Return still logs exactly as typed. Slices after P-15. Also "Log this keeps what you
  typed" (a fix to today's crumb) now. Options: one-off activities via "All results →"
  (recommended); whether a kept line counts as the step. Recommended: **go, with the panel's
  refinements**.
  **Answered 2026-11-21: go, with the panel's refinements; one-offs via "All results →"; a kept
  line counts as the step (visible chip).** → P-24 (Now), P-25, P-26 (Next, after P-15). B-03 is
  `building`.
- **D-7 The graph is Home** — [B-04](product/briefs/B-04-graph-is-home.md). **Answered 2026-11-22 in
  conversation:** the graph is Home (list → "Wanders" tab, Graph tab removed); first run is a 1-2-3
  (declare an intention → plan its next step → see it); tapping a node gives quick actions at the log
  box; threads are called "wanders". → P-34, P-35, P-36, P-37 (Now).
- **D-8 Naming what it's for** — [B-05](product/briefs/B-05-naming-what-its-for.md): how to name a
  why, link what you already did, and offer a first step (Home with logs, the empty-app 1-2-3, and
  a why's page). Panel run 2026-11-22. **Answered 2026-11-22: go with the panel's combination**
  (start from what you did on Home, the refined 1-2-3, name → step → link everywhere, a why's page; no
  "because…" for now). → P-38 (polish, Now), P-40, P-41, P-42, P-43 (Next).
- **D-9 The intention stack** — [B-06](product/briefs/B-06-intention-stack.md): Home keeps the graph
  on top; under it a stack of "toward" (a flame graph of intentions: the why as the base, the next
  step on top), re-anchored at any level, a pager between sibling chains, and a next-step spotlight
  docked above the log box. Panels and a three-lens research audit run 2026-11-22. **Answered so far:**
  A + C's focus; a why holds its own step; layers are the chain of "toward"; it lives on Home; set it
  down; one home + mirror for two whys; the spotlight shows only what you pick; steps never age; rest
  after a pop; the anchor resets to All; screens without explanations. **Refined through revision 10** (circles, a
  trail of done steps, the wanderer, a quiet "What's next" card with log one tap behind, cold start).
  Owner first said "not yet — keep refining" (revisions 11–12 followed). **Answered 2026-11-22
  (`/product implement`): go, at revision 12.** → P-48 to P-55, with P-19 (chains) before ↓ Smaller.
  P-47 folded into P-48; P-38, P-41 and P-42 superseded (see Cut).
- **D-10 Wanders and Activities as pull-outs** — **answered 2026-11-22 by the owner:** one sheet
  from the bottom (Wanders | Activities), the tab bar removed; logs-only Home shows each log's words.
  → P-57, P-58.
- **D-11 A calmer Home: ＋ to log, quick actions, pulse** — **answered 2026-11-23 by the owner:** a
  round ＋ replaces the What's next / Log toggle (What's next always shown); the log field
  autocompletes past entries and staged steps, and tapping a node attaches; the "Toward something?"
  question is removed; each node has a ＋ and selecting it pops quick actions; a log pulses its
  path; the summary line, button list and "All" go; unattached logs show as loose labelled dots.
  → P-60 to P-63 (supersede P-49's toggle and P-50's "a tap attaches").
- **D-12 Wanderment and Mindstream** — **answered 2026-11-23 by the owner:** Wanderment takes the
  stack: port Mindstream's Focus model as chains (no timers, nodes never done); a companion prompt
  ("what are you up to?") is Wanderment's front door; Mindstream keeps ThinkPad or retires. B-06
  feature work pauses; P-62 parked. → P-64 (brief B-07). See
  `docs/product/discovery/2026-11-23-mindstream-comparison.md`.
- **D-13 B-07: under the night sky** — **answered 2026-11-23 by the owner: go, and reword
  STRATEGY.md's refusal** (→ P-65 to P-70). Brief:
  `docs/product/briefs/B-07-night-sky.md`. Go on slice 1 (the trailhead front door), then 2–6, with
  DESIGN.md's "graph is Home" and Home-capture rules updated? And reword STRATEGY.md's refusal of
  "milestones" to "no schedules, deadlines or progress toward a goal" so landmarks and saved routes
  fit? Recommended: go, and reword.
- **D-14 B-08: constellations** — **answered 2026-11-24 by the owner: go, with changes** (a sticky
  "done" chip for things already done — they light and settle at once, several in a row; pursuits
  rise lit and their glow fades like warmth; kinds fixed plus "write"; a quiet "Toward…"). → P-73 to
  P-77. Brief: `docs/product/briefs/B-08-constellations.md`.
- **D-15 One home** — **answered 2026-11-24 by the owner:** the trailhead and the sky become one
  home (a session is the camera looking up over the same sky); stars at rest faint and unlabelled;
  a session ends by itself after a choice; Map as a signpost by the lantern. Folded into B-08 (→ P-73,
  P-74). Discovery: `docs/product/discovery/2026-11-24-one-home.md`.
- **D-16 B-09: the home — a live map above, the prompt below** — **answered 2026-11-24 by the owner:
  go** (feed: a random few drawn once a day; last three weeks, a calm sky beyond; Map's depth into the
  lit map and the sheet) → P-79 to P-83. Brief:
  `docs/product/briefs/B-09-home-live-map.md` (UI audit and panel folded in).
- **D-17 B-10: fewer parts — a calm journal in a playful world** — superseded 2026-11-24 by B-11
  before a decision. Brief: `docs/product/briefs/B-10-refined-home.md`.
- **D-25 B-18: Places — a routine keeps named links to where its work lives** — **answered 2026-11-27 by the
  owner: go** ("Let's build the references, because I think that's a simple feature that would make
  sense"; confirmed here: "Proceed"): on the routine; web links, files, places in other apps, physical
  places; a named link that opens; the word "Places"; tile door, Plan and panel; typed addresses with the
  first slice → P-109, after P-98. Brief: `docs/product/briefs/B-18-places.md`.
- **D-24 B-17: a library of methods and adding one where you write** — **answered 2026-11-27 by the owner**
  (relayed from the second session): "Go, after P-98"; words "Library and Copy"; the composer "Only when
  summoned" ("@" or Add's "a routine"; typed words stay words); contents "Conventions in, waits out".
  → P-104 (library + house style), P-105 (adding from where you write), P-106 (templates, after P-99).
  Brief: `docs/product/briefs/B-17-shelf-and-composer.md`.
- **D-23 B-16: an amendment to P-98 and P-99** — **answered 2026-11-27 by the owner: "Go on the amendment,
  P-98 follows P-97 directly"** (relayed from the second session). Order: P-97 → P-98 → P-99 → P-100.
  Three rules (order is dependency; an empty list is "no"; parts in any order join before what follows)
  and a for each whose list can grow and be kept in the routine. The earlier B-16 model (open items,
  "Blocked by…", "next:") is withdrawn. Brief: `docs/product/briefs/B-16-thread-queues.md`.
- **D-22 B-14: context first** — **answered 2026-11-26 by the owner: go on slice 1, led by step outputs**
  (owner-notes) → P-96. Slices 2–3 still wait. Was: a tree of threads under one main thread, a run queue that holds each
  thread's depth-first next item with its path, routines as functions with parameters, and a way back in
  (path, values, last step on the note). Supersedes D-21 / B-13. Brief:
  `docs/product/briefs/B-14-context-first.md`. Recommended: **go**, slice 1 first.
- **D-21 B-13: tasks that hold tasks** — one entity, the task; a task that holds tasks keeps its order
  and its place (the owner's "stack"); a routine is a template that stamps out a task; Done takes a task
  off; home is the root. Brief (second draft): `docs/product/briefs/B-13-stacks.md` — the model, 16
  to-do-app journeys replicated, slices, four questions. Recommended: **go**, slice 1 first (a migration).
- **D-20 Home is one standing queue** — **answered 2026-11-25 by the owner: go** ("Implement", on the
  proposal recorded in owner-notes) → P-94. No separate brief; the item carries the design.
- **D-19 B-12: plan and run look different** — **answered 2026-11-25 by the owner: go on the Plan
  surface now** (a change made in Plan changes the routine; the other open questions take the brief's
  defaults); declaring a routine in context, shared routines and inputs get another draft first → P-90.
  Brief: `docs/product/briefs/B-12-plan-and-run.md`.
- **D-18 B-11: your ways of doing things, run one step at a time** — **answered 2026-11-24 by the
  owner: go** (the first implementation: groundwork, then home, the runner and Break it down, alongside
  today's home) → P-85, P-86. Brief: `docs/product/briefs/B-11-context-stacks.md` with
  `B-11-journeys.md` and `B-11-capabilities.md`; mockups `.polish/product/b11-r2-final/`.
- **D-3 Native builds** — start EAS development builds (needs an Expo account) so `[native]` items can
  be verified on devices?

## Known edge cases (accepted for now)

- Import: a backup file with the same JSON key twice keeps the later record silently (JSON.parse
  can't see duplicates; P-04 audit F10).
- Web, desktop: reloading the window in use while a second visible window waits hands the data to
  that window; the reloaded one waits and says so (P-29, audit F7).
- Web: a first launch whose open keeps failing with WebKit's held-file error waits and never falls
  back to localStorage, since falling back over held files could fork the data (P-29, audit F17).
- The thread page's crumb shows no "loaded" state when its step is staged in the log box (the
  Composer's step chip does); its accessible name says what a tap will do.
- Picking an `@` suggestion joins the two sides with exactly one space, so extra spaces typed around
  the `@word` collapse ("a @make    b" → "a b").
- Native only: until the platform reports the selection, the caret after an edit is guessed; with a
  repeated letter ("aab" → "aaab") the guess can be one off, and the next selection event corrects it.
- An old-version tab: entries created there are added here; its edits and deletions are not (the app
  says so).
- Web builds can't detect screen readers, so the toast auto-dismisses after 6 s there (it pauses on
  hover/focus and is announced politely).
- The web crumb's accessible name is its visible text ("learn the F chord Log this"); native gets the
  fuller DESIGN.md sentence.

## Done log

Newest first. One line per batch: date · items · commit.

- 2026-11-28 · P-117 — the work queue on Home: an "Up next" heading with the first row not waiting marked Next; ↑ Queue on a routine (My routines, read-only Plan, a call row, the library preview) puts its depth-first leaf on the queue as a paused run at the end; ↑ Queue on an In any order part queues that part (`queued` on the run); an "Add to the queue" field adds one-off tasks (an unnamed `task: true` routine with one step, plus its run) with Done and Undo, Edit words and Remove; tasks and parts drag and move like any row; taking a part off never stops its run. Old data reads as today; nothing converted. evidence: golden p117-* frozen from 91788d4 (with what an old build shows for a task), workQueue (20) + golden (9) + persistence (5) tests, go-work-queue spec at 390×844 and 195×422, `verify.sh`. audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (deferred, owner 2026-11-27).
- 2026-11-28 · P-116 — the composer, slice 2: Learn it asks for parts and topics (woven with a short subject: "What parts of drawing hands could you practise on their own?") and leaves out Practise or Study when empty; the follow-up "Is that all of them, or will you find more as you go?" (That's all · I'll find more) keeps or removes the list's adjusting step; Find out takes what was typed as the question, the guess as the first step, "Where would you look first?" as a kept list, and calls a "Find out more" copy for leads; Decide takes what was typed as the decision and passes options and what matters to its steps; Make it gains "Try each of these, or pick one now?"; two library steps reworded so answers read naturally. evidence: composer + phrasing tests (1566 unit, 0 wrong in the corpus), go-composer spec (30) at 390×844 and 195×422, implicated specs, `verify.sh`. audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (deferred, owner 2026-11-27).
- 2026-11-28 · P-114 — starting with a composer (B-19 slice 1, with 1a): New asks "What do you want to do?" (example: learn to play piano) and offers five starts, the one the first words point to filled (Work it out when nothing is recognised), plus Start from scratch; Make it and Work it out ask at most three plain questions in Plan's look with a "So far" list, write each answer into the routine's draft, and end in Plan in Edit with "Made “X”" and Undo; the other starts copy their template straight to Plan. Phrasing rules (`composedName`, `thingSaid`, `whatFor`) are ours, tested on a 72-phrase corpus (0 wrong); `compromise` measured (+21 % JS, improves 2 of 16 plain outputs, wrong 11 of 13 on "to") and not added. A UI audit ran first (`ui-audit.md`). evidence: phrasing (77) + composer (35) + store (5) tests, go-composer spec at 390×844 and 195×422, 208 implicated e2e, `verify.sh`. audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (deferred, owner 2026-11-27).
- 2026-11-28 · P-113 — a routine can call itself: Plan no longer refuses a routine as its own step (directly or through another), the row reads "this routine"; each call is its own level with its own inputs (the stored input now stands as any call's input does, so Find out ▢ passes each lead in); a deeper level is named by the value it was called with ("lead: pricing"), long paths collapse to first › … › last two; depth stays 64 and Step in at the limit says "Can't step in any deeper". evidence: golden p113-* frozen from ea9c98f, selfCall (11, red at base) + persistence (5) + golden (10) tests, go-self-call spec at 390×844 and 195×422, 202 implicated e2e, `verify.sh`. audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (deferred, owner 2026-11-27).
- 2026-11-28 · P-115 — Plan: Edit, then Save or Cancel: Plan opens read-only (no grips, Add or step ···; disclosure, a row's view and Places still work); Edit (the left side door) starts a draft; every change goes into it with step-by-step Undo; Save (filled) writes it as one change with one Undo; Cancel discards it with an Undo; + New opens into Edit; runs and home read the saved routine until Save; the draft is stored on the routine (`draft`), survives reload, journal, fallback, hand-over and export/import, and Plan reopens in Edit; a routine changed elsewhere asks before Save replays over it; old data reads as no draft. evidence: golden p115-* frozen from 3790d66, draft (19) + store (9) + golden (12) + persistence (8) tests, go-plan-edit spec at 390×844 and 195×422 (the accidental drag, then Cancel), `verify.sh --full`. audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (deferred, owner 2026-11-27).
- 2026-11-28 · F-3, F-2 — the four held fixes, by owner ruling (Back keeps values across a "Repeat from here" round; removing the call the run is inside hands its values back; a `queue` this version can't read is kept; Home's queue steps into a call's first step), the panel's "Back to …" names where Back lands; and the surfaces review: a template copied under a callee's name is refused; Copy says "which uses your “X”"; a for each's kept list is not read as an ask; "@" chips wrap at 195 px; sheets speak "blank" for ▢; home's Resume says its routine and why it is off; "@…" survives Close; dead assertions made real; four two-job library steps split; tab arrow keys and home Alt+↑/↓; short hints on Where, the pause note, list rows, the step and value fields, Add ("Type @ for a routine, { for a value") and Gives. evidence: f2 domain + store tests (14 red at base), F-3 persistence tests (4 red at base), go-final-surfaces spec, `verify.sh --full` (479 e2e). audit: 22 reported · 20 reproduced · 18 fixed · 4 deferred (the final review, `.polish/product/final-audit-surfaces.md`; self-calls and the library door left to their own items).
- 2026-11-28 · F-1 — final review fixes, engine and stored data: Back after a for each keeps every item's value; a Jump forward collects for each rounds and joins In any order blocks, a Jump back says what it dropped; a redo replaces only its own share of a joined list (`givers` per item); removing in Plan the for each or In any order the run is inside hands values back; See ahead drafts are kept (session only) across Pause, Back, Jump and Plan; a part ended by Step out of its last call reads finished; Start/Next on an unreadable parts record say so; Copy gives each shared breakdown its own copy; rebuilt records (parts, kept-list refs, Jump by path, Start over) keep what this version can't read; an oversized kept list is locked, never cut; Undo of a take-up is exact. Left: an older build open in another tab (owner, with the PWA update flow); four fixes held by older tests → F-3. evidence: f1 domain + store tests (26 red at base), F-1 persistence block (7 red at base), go-chunks drafts e2e, `verify.sh --full` (971 s). audit: 25 reported · 22 reproduced · 18 fixed · 7 deferred (the final review, `.polish/product/final-audit-engine.md`, `final-audit-storage.md`).
- 2026-11-28 · P-104, P-105, P-106 — the library (B-17 slices 1–4): My routines gains Yours | Library (opens on Library while Yours is empty; Find shows both); 15 methods and 5 templates ship in the export format and pass the import check; a row shows one line on what it is for and opens a preview with Copy (one write, one Undo, brings what it calls by name, theirs used where the name exists), Open yours, or Copy… for templates (a name in use is refused); "@" and Add's "a routine" list Yours and Library under headings, a library row's Copy and add copies and adds in one Undo, and Return never picks a library row. A test fails the build if any library routine breaks the import check or the house style (docs/product/library.md). evidence: library tests + persistence, go-library and go-templates specs at 390×844 and 195×422, 149 implicated e2e, 1243 unit tests, `verify.sh` (full suite deferred to the end). audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (deferred to the final review, owner 2026-11-27).
- 2026-11-28 · P-99 — In any order: Plan's Add makes an In any order block of parts (inside it, Add a part); on the runner the parts are listed and the filled button reads Start/Resume <part>; each part keeps its own place and values (put down and handed back, never seen by another part); the pull-up panel and a home tile's ··· show where every part stands at every level (first / at <step> / finished / stopped) and tapping one moves there; the step after the block can't be reached until every part has returned or been stopped; what parts give under one name is collected into one list in order given. Stored as a breakdown with `any: true` plus a parts record (older builds read a breakdown; no migration). Parked by the owner: joins that reopen. Also fixes four See ahead value-loss bugs (typing over gets "Changed {name}" with Undo; an empty draft means unchanged; a refused draft refuses Next and says so; Step out keeps or names drafts). evidence: golden p99-* frozen from 475e70d (with what the old build shows), anyOrder (23) + golden (10) + persistence (6) + p112 tests, go-any-order spec at 390×844 and 195×422, 189 implicated e2e, 1210 unit tests, `verify.sh` (full suite deferred to the end). audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (deferred to the final review, owner 2026-11-27).
- 2026-11-28 · P-112 — See ahead: a toggle in the runner's bottom bar (off: one step as before); on, the steps in view are one condensed sheet (16 px rows, a giving step's field on one line), a dashed "then: <words>" row pulls the next step in and Fewer takes it back, steps with insides open in place as an outline (P-111's control), spacing tightens with more rows but never below 48 px targets, then scrolls; rows follow the engine's own Next; Next takes everything in view as done in one move with one Undo ("Took N steps as done"); nothing stored. evidence: chunk (16) + store (2) tests, go-chunks spec at 390×844 and 195×422, implicated runner specs, 1166 unit tests, `verify.sh` (full suite deferred to the end). audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (deferred to the final review, owner 2026-11-27).
- 2026-11-28 · P-100 — Home is one queue: one ordered list with no sections; each running, paused or waiting run is a row with its step (held values), a short path below the first level and its pause note; the filled Resume takes the top row; a new run goes to the bottom; rows reorder by a grip or the ··· menu (Move up / Move down / To the top) with Undo; a finished run leaves. The order is a `queue` number on each run (old data reads oldest first, today's order; nothing converted). evidence: golden p100-* frozen from 0b67fb1, queue (12) + golden (7) + persistence (5) tests, go-queue spec at 390×844 and 195×422, 14 implicated home specs, 1148 unit tests, `verify.sh` (full suite deferred to the end). audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (deferred to the final review, owner 2026-11-27).
- 2026-11-27 · P-111 — a breakdown opens its own view in Plan: a broken-down step or a for each is one shut row; its chevron (or a tap on its words) opens it at `?at=<row>` with a path one up, its words as the heading, its own steps and its own Add a step; the browser's Back returns; Plan opened from a run opens where HERE is; calls stay calls. The shared insides control (`Insides.tsx`) is ready for the runner's chunks. Also, owner rulings on P-110: Back keeps values; a Plan edit never clears a run's values. And "@": an exact name ranks first; an unchanged "@<name>" step stays words. evidence: planAt (14) + backKeeps (7) + persistence tests, go-breakdown-view spec at 390×844 and 195×422, 1124 unit tests, implicated specs, `verify.sh` (full suite deferred to the end). audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (deferred to the final review, owner 2026-11-27).
- 2026-11-27 · P-110 — values follow the place: a value is held only while its giving step is above the place (or is the place); every move clears values given below it, a move back also clears the step it lands on, with a notice and one Undo; no "not given yet" chips; Plan during a run and "Resume at …" show held values; "Last ran" on home; "@" stays open across spaces, "@<routine>" becomes a call, works while changing a step, and an existing "@<name>" row offers Make it a call. Runs stored before are corrected on read, nothing deleted. Also fixes three P-108 repros (kept-list reorder dropping items, duplicate kept refs, Step in on a self-held routine). evidence: golden p110-* frozen from 1b005ac, 26 domain + 4 store + 10 golden + 6 persistence tests, go-place-values spec at 390×844 and 195×422, 1102 unit tests, `verify.sh` (changed specs; full suite deferred to the end, owner 2026-11-27). audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (deferred to the final review, owner 2026-11-27).
- 2026-11-27 · P-108 — kept lists, a for each's own list, and values that are routines: a for each over a list kept in the routine (rows under the block, items stay across runs; one added comes round next sitting) or its own list asked on arrival (local to the block); a step can give a list held at its level or above; a value can be a routine held by reference (`▤ {name}` rows, Step in on the runner; a removed one reads "(removed)"); lists of routines; "@" lists names given above. Also fixes P-107's place-keeping (duplicate or renamed items no longer skip or repeat: the loop compares the list it last saw). No migration. evidence: golden p108-* frozen from ee66a65 (with what the old build shows), 32 domain + 10 golden + 6 persistence tests, go-kept-lists spec at 390×844 and 195×422, E2E_SLOW repeat-each=5, 1056 unit tests, `verify.sh --full` (397 e2e). audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (deferred to the final review, owner 2026-11-27).
- 2026-11-27 · P-107 — for each over a list given above: Plan's For each… (once a name is given) adds a loop block from sentences "item in {list}", with "@" to call a routine per item; the giving step's list sheet (one row per item, + Add another, paste offers to split, never at commas); inside, "item 2 of 3: <item>"; each round clears values given inside; what each item gives is collected into one list after the block; giving the list again keeps the loop's place, carries on to added items, ends past the last; an empty list passes through; Undo. Stored as a breakdown with `each` (older builds read it as one; no migration). evidence: golden p107-* frozen from 6f4afea (with what the old build shows), 22 domain + 5 store + 9 golden + 6 persistence tests, mutation checks, go-foreach spec at 390×844 and 195×422, E2E_SLOW repeat-each=5, 1008 unit tests, `verify.sh --full`. audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (deferred to the final review, owner 2026-11-27).
- 2026-11-27 · P-109 — Places: named links on a routine (B-18 slice 1): Places… in Plan's routine menu (add, change, reorder, remove, with Undo); the names under Plan's heading; the list in the runner's pull-up panel; a door on a home tile only when the routine has places; "Open <host>" rows for addresses typed in steps, values and the pause note; only http(s) opens — any other scheme, including from an import, shows as words; `places` stored on the routine body (old data reads as none, unknown shapes kept). evidence: golden p109-* frozen from 173867e, 22 domain + 2 store + 6 persistence tests, go-places spec at 390×844 and 200 % text, 966 unit tests, `verify.sh --full` (387 e2e); the owner's iPhone check is pending. audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (deferred to the final review, owner 2026-11-27).
- 2026-11-27 · P-98 — calls: a routine as a step (Add's "A routine" or "@"), its row showing what it asks (with {x} · with {y} as x · with <words> as x · asks {x}) and what it gives; inputs resolve typed → by name → asked and are the callee's own copy; leaving hands back only what the row gives, one name given twice becomes one list; passing a call or breakdown without stepping in asks for owed names after Next / Step out (never on the step); calls to a removed routine say so and can't be stepped into; Plan refuses a routine as its own step; Copy… with Undo; removing a called routine names its callers. No migration (older builds read a call as Step in). evidence: golden p98-* frozen from 671e654, ~30 unit/store/persistence tests, go-calls spec at 390×844 and 195×422, 928 unit tests, `verify.sh --full`. audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (deferred to the final review, owner 2026-11-27).
- 2026-11-27 · P-97 — My routines and a calmer home: a My routines page (⌂ Home top-left) lists every named routine A–Z with accent-folded headings, Find and tag filters, rows saying when a run is going, and a ··· with Start, Plan, Tags…, Remove; tags are typed on a routine (Plan's ··· → Tags…) and stored in its body (no migration; a newer shape is never overwritten); home shows only runs in motion, split into Ongoing (no end) and Finishing (has an end), with My routines and + New as side doors; going home always lands on home. evidence: golden fixture p97-* frozen first, go-routines spec red on the base build, tags through reload / journal / fallback / hand-over / export / import, 887 unit tests, the whole e2e suite, every routine from older fixtures still reachable, `verify.sh --full`. audit: 6 reported · 4 reproduced · 6 fixed · 0 deferred.
- 2026-11-27 · P-103 — conventions, from an exhaustive audit of the built UI: a quick second tap can never end a run (Done has its own ✓ and ignores presses for 0.6 s after it appears, wherever you arrive from); the way out is always top-left; Plan opened from the runner offers "Back to the run"; a paused tile shows Resume; removing a step shows Undo, removing a routine asks; a paused run can be ended from its tile (final, asks first, keeps its note); removing a routine or its last nested row never strands a routine (it keeps a home tile); one destructive dialog everywhere; an empty home offers + New; ↻ for repeat, › for open; the step field grows, Insert/Add sit below, @ or { at a word start opens the names list, inserted names are spaced; the update banner covers nothing, Jump moves by arrows, Settings errors look like errors; the visible name is the placeholder "Routines" (database, keys, base path and backup format unchanged; old exports still import). evidence: go-conventions spec red on the base build (incl. the double-tap ending the run), 853 unit tests, whole e2e suite, old exports and golden fixtures importing, `verify.sh --full`; not tried on a real phone. audit: 8 reported · 6 reproduced · 8 fixed · 0 deferred.
- 2026-11-27 · P-102 — every ··· opens a small menu anchored to its button (Plan, home tiles), closing on an outside tap, Esc or Back (Back never leaves Plan), with a hidden Close for screen readers; the step menu reads Edit · Add a step after · Break it down · Gives… · Remove (red, last); a wait offers "Make it a step"; Move up / down by pressing the grip (or in the menu under 340 px), Alt+↑/↓ and screen-reader actions; finishing a run is final — "Done with <name>" has only a ×, every notice has a ×, Undo is a labelled button apart from it; Step out reads "Left <level>". Also fixes P-101's CI races: the runner's late focus stole focus (focusSoon gives up once focus has moved), menus return focus at once. evidence: go-menu and rewritten go-plan / go-notice specs red on the base build, the three CI flakes 55/55 under the slow mode, 840 unit tests, the whole e2e suite, `verify.sh --full`. audit: 9 reported · 5 reproduced · 9 fixed · 0 deferred.
- 2026-11-27 · P-101 — moves like a debugger and a calmer home: the runner's bottom row is Step in · Step out · Next (Done only on the press that ends the run), Pause and Plan in the top line; Pause asks for an optional note; home keeps its order, marks the last run, and a paused tile resumes on tap; "planning" is gone as a state; Plan's Home back in the band; notices hide on the next tap while Undo stays until the next change (panel, Ctrl/⌘+Z, Plan's ···); values typed in a sheet, a trace of where a value came from, hoisted gives, an Insert button; Start over (the run or one level) with a confirm and Undo; a value for a step already passed can be given from the values row; removing a giving step names its readers, which then ask (dashed in Plan). No new stored fields. evidence: go-moves and go-restart specs red on the base build, 833 unit tests, the whole e2e suite, golden fixtures loading, `verify.sh --full`; not tried on a real phone. audit: 9 reported · 7 reproduced · 9 fixed · 0 deferred.
- 2026-11-26 · P-96 — values, and one way to move on the runner: a step gives a named value (Plan: Gives…, a names bar above the keyboard, chips); later steps show it in place; a values row opens a sheet with where it came from, what reads it, Keep and Close; a routine's own given names never collide with its parent's; a reading step with no value asks; a new round clears values given after the divider so they ask again; values stored as lists from the start (no migration). One navigation scheme: top = context only, the filled button lowest, side doors one row above (Pause and go home · Plan / Step in; ⌂ Home on Plan), Finish now in the pull-up panel; Next reads Done only when it ends the whole run and finishing goes home with Undo, never Plan; the paused screen and "Ends here" are gone; home has no title or prompt, the paused run carries its values and Resume is the bottom bar; notices in their own row. evidence: golden fixture p96-* frozen before the engine, 795 unit tests (values, scope, rounds, Undo value by value, persistence on every path, fuzz), go-values / go-nav / go-pause specs red on the old build, `verify.sh --full`; not tried on a real phone. audit: 7 reported · 5 reproduced · 7 fixed · 0 deferred.
- 2026-11-25 · P-95 — friction batch from the owner's first real use: the runner has a Home that pauses (no "Stop?" ask; it used to clear every run's status so the way back was lost), home shows the paused run first with Resume and reopening lands on home; the prompt only finds what exists and New ("New: <words>") makes; Undo only after something is lost or reshaped (kept for Jump to, ending a run and any fold of old this-run changes); Plan rows have a drag handle (one drag, one Undo; hidden below 340 px, Move up / down kept). No stored-data change. evidence: new and rewritten go-* specs (each red on the base build), the p90 golden fixture through the store for the fold, 686 unit tests, `verify.sh --full`; drag not tried on a real iPhone. audit: 7 reported · 6 reproduced · 7 fixed · 0 deferred.
- 2026-11-25 · P-93 — Plan on a phone: while the keyboard is up, the notice and Resume / Start move below the rows instead of sitting over them, and after every add or edit the list scrolls so the field and the step just added are in view; the add row has a leading + and "Add a step", and its ↵ became the word Add (shown when there are words). evidence: `e2e/go-plan-keyboard.spec.ts` (keyboard at 45 % of the height, 390×844 and 200 % text, adding and rewording mid-list; 5 of 5 red before, green after), go-plan, go-a11y, go-home specs, `verify.sh`; not checked on a real iPhone. audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred.
- 2026-11-25 · P-90 — the Plan surface: planning and running are two surfaces. The runner's middle button is Plan (Step in on a routine); Plan is a light pinned band with PLAN and Home, the routine's name, "planning · at <step>", rows with HERE, a movable "Repeat from here" (one press, one row), Add a step, a step menu in words, Undo after every edit, and one filled button Resume at <step> / Start; the edge of a goal is Plan with Done; a change made in Plan changes the routine and repairs every open run in the same write; home tiles show the mode and a New tile; creating makes a routine and no run; See it all, the plain editor, the break-down sheet, Keep and this-run-only edits are gone; runs from the previous build with this-run changes are folded into the routine on first opening Plan, with Undo; an engine bug that could leave a run inside a removed step fixed; no migration, backup format unchanged. evidence: golden fixture written by the previous build, 674 unit tests (mode table, repair table, fold, fuzz), 76 mutation checks, `e2e/go-plan.spec.ts` and the rewritten go-* specs, the auditor's byte-equal check of the retired app's data, `verify.sh --full`. audit: 10 reported · 5 reproduced · 7 fixed · 3 deferred.
- 2026-11-25 · P-89 — the old app is retired: 112 files deleted (14 routes, 27 components, 22 domain modules, 29 unit test files, 20 specs); every old address lands on the new home; Settings moved into the new app (dark) with Export, Import and its preview, where the data lives and the version, and a line saying earlier data is kept when there is any; the import confirm now has Cancel filled and first; no stored data deleted or converted — wanders, activities and the five settings stay in the database, the journal, the fallback, export and import; DESIGN.md, STRATEGY.md, the README, CLAUDE.md, the skills and agents rewritten for the app that is here now; 18 roadmap items that only concerned the old app closed as superseded. evidence: golden fixtures written by the two previous builds (`src/storage/golden.test.ts`, 21 tests, green through every step), a guarantee table mapping each removed storage test to the one that now proves it, 568 unit tests, the whole e2e suite (200 passed), the auditor's own base-build data loading deep-equal and a real old-build tab beside a new one, load with 4,000 lines unchanged, `verify.sh --full`. audit: 9 reported · 4 reproduced · 6 fixed · 3 deferred.
- 2026-11-25 · P-88 — the new app opens by default: `/` (and the installed icon) lands on the new home, opening where you left off when a run is in progress; the old home moved to `/old` with everything in it working as before, and its own home links (sheet close, Back fallbacks, the history mark) stay inside it; the new home keeps its "Back to Wanderment" button, now pointing at `/old`. evidence: new spec `e2e/go-default.spec.ts` (20 tests, failing before the change), 13 old spec files repointed (start address and old-home URL only, nothing removed), the whole e2e suite twice (364 passed), 1007 unit tests, `verify.sh --full`. Light tier (routing): no separate audit. audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred.
- 2026-11-24 · P-86 (B-11 slice 1) — the first usable slice of the new app, on its own route `/go` beside today's home (one added row in today's sheet, "Run a routine"): home as tiles with "I'm going to…" searching them and "New: …"; a pure engine (run + verb → run) with a tolerant reader; routines with steps, wait steps and the Repeat divider (until I'm done / a number); the runner — context line with Done, the sticky note, Pause · Break it down / Step in · Next, the last-step mark, notices with Undo; the pull-up panel (round, then, Back to, Jump to…, Change the words, See it all, Keep in); Break it down for this run with Keep; the edge of a goal asking for the next small step; leaving a level offering this run's changes; Pause with a reason, the paused screen, Home asking first; "waiting for … · since"; See it all, Jump to…, a plain routine editor; one pressed verb queued while a tab reconnects. evidence: 1006 unit tests (228 new; every row of the execution table, a random-walk fuzz, persistence round trips), new e2e specs `e2e/go-*.spec.ts` for J01–J05, J10, J29, J34–J39 and an accessibility pass, the builder's screenshots in `.polish/archive`, `verify.sh --full`. Not verified: native, a real phone keyboard and real text scaling (web only, by window size); single-letter shortcuts were removed pending a settings switch. audit: 23 reported · 18 reproduced · 19 fixed · 4 deferred.
- 2026-11-24 · P-85 (B-11 groundwork) — storage for any kind of record, no visible change: one list of collections drives the journal, undo, the localStorage fallback, tab hand-over, load / save / replace, export and import; backup format 2 is always written and format 1 still imports (a newer one is refused); migration 4 adds `routines` and `runs` tables only, nothing converted; strict import refuses a format-2 file missing its routines or runs; ids that are method names can now be deleted; the import preview names routines and runs. evidence: 778 unit tests (64 new, written first and shown failing before the change), a differential fuzz against the previous code identical for wanders and activities, a real schema-3 → 4 upgrade with a pending old-format journal, load with 4,000 activities unchanged (~870 ms), `verify.sh --full`. Known and accepted: once migration 4 has run, an older build shows its blocked / reload screen, so the deploy cannot be reverted. audit: 13 reported · 3 reproduced · 7 fixed · 6 deferred.
- 2026-11-24 · P-79, P-80, P-81, P-82, P-83, P-84 (B-09) — the home: the composer at the bottom ("I'm not sure" beside the field, the question a small heading, suggestions and the done chip above the field); above it a live map — a random few of the last three weeks' lines, drawn once a day, words and when in words, a calm sky beyond; "I'm not sure" lights the map in place (whys and wanders as nodes, routed links, nothing moving); attaching lands visibly in its node; the grabber (tap or swipe) opens the sheet with a visible Close and Explore / Settings / Export, and its search lights the matching stars above; the graph Map retired (`/map` → the lit home) · evidence: `src/domain/{feed,litMap,searchSky}.test.ts`, `e2e/{live-map,lit-map,attach-lands,home-sheet}.spec.ts`, whole suite 242 passed; UI audit before building (`docs/product/briefs/B-09-home-live-map.md`) · audit: 72 reported · 72 reproduced · 72 fixed · 0 deferred (the end-of-run full e2e run; one app bug — Back closing the sheet after reopening an activity — the rest specs moved off retired Map behaviour) · this commit
- 2026-11-24 · P-78 — CI pre-gates (owner: "Deploys are failing. Ensure we have proper CI pre-gates"): the deploy now waits for the whole e2e suite (`needs: [build, e2e]`), so a red or flaky run never publishes; `scripts/polish/verify.sh` adds an "e2e-ci-like" pass — the changed specs again at CI CPU speed (`E2E_SLOW=4` via `e2e/fixtures.ts`, 2 workers, no retries) — so timing races fail before the push; the two CI flakes fixed at the cause (sky fix 11 measured while landmarks rose; one-home's 4,000-line load outlasted the default wait — noted on the per-log-cost perf item) · evidence: both specs 3/3 at E2E_SLOW=4, retries off; `.github/workflows/deploy-web.yml` · audit: 2 reported · 2 reproduced · 2 fixed · 0 deferred (CI run 45316632032) · this commit
- 2026-11-24 · P-74, P-73 (B-08 slices 1–2 with D-15) — one home: the sky is drawn once; at rest your recent lines are faint unlabelled stars (last ~60 days or ~12 lines; never dimmed by absence), whys brighter guiding stars, Map a signpost; "I'm not sure" or a star tilts the camera up into a session over the same sky (the sky, a why's wanders, a trail), which ends by itself after a choice, or by Esc, Back, a swipe down or tapping the ground; `/sky`, `/star`, `/trail` open it tilted. The rise: Return saves the line as typed and lifts it as the session's heading — a lit pursuit with ✦ Done it, ↳ First step, Toward… and Undo of the Return; the sticky done chip lights and settles lines at once; Undo carries into the toast when a session ends; "Kept, loose · Move it?" retired; a lit glow fades like warmth; additive `lit`/`settledAt` (migration 3; old lines read settled) · evidence: `src/domain/{home,rise}.test.ts`, `src/store/trailhead.test.ts`, migration/persistence/import tests (mutation-checked), `e2e/{one-home,rise,trailhead,sky,transitions}.spec.ts`; old-release migration checked by the auditor · audit: 9 reported · 7 reproduced · 8 fixed · 1 deferred (F8 accepted: an old-release tab rewriting a line resets lit to settled, no text lost) · this commit
- 2026-11-24 · P-72 — transitions that move through the picture: looking up sinks the hills and fades the stars in; a star raises its landmarks and walks the wanderer to camp; a trail walks the wanderer up the path; back reverses; Map dims in like dusk; only the picture moves (text and controls never do), never blocks input, ≤ 600 ms; Reduce Motion: none · evidence: `src/domain/passage.test.ts` (18), `e2e/transitions.spec.ts` · audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (Light tier; tests first, e2e run once at the end) · this commit
- 2026-11-24 · P-71 — brief B-08 "Constellations" written with the owner's landing folded in; mockups G–J; persona panel (6 personas, 3 panelists) synthesized; owner answered D-14 go with changes · evidence: `docs/product/briefs/B-08-constellations.md`, `.polish/product/panel-B-08-{1,2,3}.md` · audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (docs only) · this commit
- 2026-11-24 · P-65, P-66 (B-07 slices 1–2) — the trailhead is Home: a night sky, "Where are we wandering today?", Return logs at once (loose) with Undo, a quiet "Move it?" (never overwrites a staged step), typing offers "Open <wander>", "I'm not sure" → look up: whys as stars in fixed places at one size, warmth and motes by heat (floor of one), recent loose lines as stray footprints with Move it?; under a star: landmarks in a fixed order, cards that name their wander, trails; a wander's trail: "Here's where we left off", Did it, footprints in words; Esc goes back; the graph moved unchanged to Map, now in the night palette · evidence: `e2e/trailhead.spec.ts`, `e2e/sky.spec.ts`, `e2e/dark-map.spec.ts`, `src/domain/{trailhead,sky,heat}.test.ts`, `src/store/trailhead.test.ts`; specs' entry route `/` → `/map` marked P-65 · audit: 8 reported · 8 reproduced · 8 fixed · 0 deferred (adversarial UI/UX audit, different model, some reasoned rather than reproduced; plus a persona panel on the built screens, all six up to yes / leaning yes; tests written first and run at the end, owner's rule) · this commit
- 2026-11-23 · P-64 — brief B-07 "Under the night sky" (`docs/product/briefs/B-07-night-sky.md`): prompt-first trailhead, whys as stars, wanders as trails with step stacks, camp, routines; persona panel (6 personas, 3 panelists) synthesized; owner answered D-13 go and reworded STRATEGY · evidence: mockups https://claude.ai/artifact/GWjaYybmi4QxeBqTpGeHHp, `.polish/product/panel-B-07-{1,2,3}.md` · audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (docs only) · this commit
- 2026-11-23 · P-61 — ＋ to log (D-11): the What's next / Log toggle is gone; the What's next card is always shown with a round ＋ that opens the log field; as you type it suggests staged steps ("✓ Clean my car · feel productive": a tap attaches and completes it), past entries (re-attaching their target), then nodes; tapping a node while open attaches; the "Toward something — or just itself?" bridge and the toast's question are removed (toast: "Logged → <node>"); DESIGN.md updated · evidence: `logSuggest.test.ts` (11, 8 mutants killed), `e2e/home-plus.spec.ts` (10), spec updates marked P-61; perf 1.13–1.23× (one 4-worker run 1.33×) · audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (Light tier, full suite) · this commit
- 2026-11-23 · P-60 — a calmer Home (D-11): no visible summary line, button list or "All" label (circles are the accessible buttons; a list only at the largest text); labels sit below every ring and never overlap; 24 pt header icons with 44 pt targets; with wanders, the last 3 unattached logs (21 days) sit as labelled dots below the graph, a new one glowing, tap to attach or open · evidence: `overview-calm.test.ts` (7), `e2e/home-calm.spec.ts` (12), spec updates marked P-60; perf 1.15–1.22× · audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (Light tier, full suite) · this commit
- 2026-11-23 · P-58 — Wanders and Activities pull out from Home (D-10): no tab bar; a "Wanders and activities" handle under the slot pulls up one sheet (Wanders | Activities, each with its own log box), drag down / scrim / Close / Esc / Back to put it away; returning from a page keeps it open; /wanders and /activities redirect to it; DESIGN.md updated · evidence: `e2e/home-sheet.spec.ts` (11), `sheet.test.ts` ×2, 38 tab clicks → `openSheet` (P-58 notes); perf 1.14× · audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (Light tier, full suite) · this commit
- 2026-11-22 · P-57 — logs show their words (owner's screenshot): with no wanders, Home's recent logs are rows, a heat-coloured dot and the log's words (cut short with "…", full text in the name), newest first, each opening its log; no cut-off "Lately" line in that state (the list is named by it for screen readers) · evidence: `overview-home.test.ts` (+4), e2e P-57 tests (4: the owner's two logs at 390 px, long text, 200 %, shading off) · audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (Light tier) · this commit
- 2026-11-22 · P-50 — tap to focus, swipe to move, tap to narrow (B-06 slice 3, D-9): one ink ring marks focus, only the focused node's step is drawn (dot or dashed ＋), a tap also attaches the next log (visible chip, one log); swiping the card (or ‹ ›, arrow keys, screen-reader actions) moves focus between chains without attaching or zooming; tapping a focused parent narrows to its subtree with "‹ All · <node>", Esc/Back to go up; focus persists after a log; the "Toward X" row removed; DESIGN.md updated (D-9) · evidence: `focus.test.ts`, store `focus.test.ts`, `e2e/home-focus.spec.ts` (10), act-from-node rewritten; perf 1.12–1.19× · audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (Light tier, full suite) · this commit
- 2026-11-22 · P-56 + CI fix — CI red since P-48: the build job's overview time test read the wall clock for heat (fixed in 9906c09, which also unblocked P-49's deploy); two e2e flakes were real app bugs: the first-run step mounted twice for a moment as the picture caught up, wiping anything typed (HomeGraph now renders the step/offer in one fixed place), and on web a stray blur after Return could send the next line nowhere (`blurOnSubmit={false}` on the log field) · evidence: new tests in `e2e/first-run.spec.ts` and `e2e/capture.spec.ts` (each failed 5/5 before), the two flaky specs 360/360 repeats under load, verify --full · audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (Fix lane, Light) · this commit
- 2026-11-22 · P-49 — Home's bottom is one slot with two faces (B-06 slice 2, D-9): a [What’s next | Log] toggle; What’s next · <node> shows its step and ✓ (logs it as typed, Undo) or “＋ add one” (inline); the node is the selection, else the wander last logged toward, and is never attached; Log is the box with one ↑ send; it opens on What’s next, flips back after a log, starts on Log with no wanders; on web typing switches to Log and Esc goes back; “Reconnecting…” shows on both faces; DESIGN.md capture rule updated (owner-approved, D-9) · evidence: `slot.test.ts` (8), store `slot.test.ts` (4), `e2e/home-slot.spec.ts` (10), fixtures switch Home to Log before logging; perf 1.08–1.20× · audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (Light tier, full suite) · this commit
- 2026-11-22 · P-48 — Home's graph as heat circles and branch lines (B-06 slice 1, D-9): circles sized by level, declared whys double-ringed, each circle coloured by heat (the warmth of the newest activity on it or anything feeding it, cycle-safe, never a sum; neutral with shading off), tapered gradient branches that never share an end point, no widths from counts (`linkWidth` gone, P-47 folded in), no dots once wanders exist, labels ≥ 4.5:1; DESIGN.md's graph rule updated (owner-approved, D-9) · evidence: `heat.test.ts` (13), `overview-circles.test.ts` (13), `e2e/home-heat.spec.ts` (4), six old-visual assertions updated with P-48 notes; perf 1.18–1.19× vs base 1.15–1.25× · audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (Light tier) · this commit
- 2026-11-22 · P-04 — import checks the file strictly (arrays, duplicate ids incl. "constructor", a newer version, wanders whose names `@` can't tell apart — refused, naming them), then shows a preview (what it holds, what changes, empty-backup warning with Cancel first, "matches what's here", "can't be undone yet"); Replace re-checks against what's here; reachable on native; focus and announcements; the keep-the-dots item was built but pulled for the perf budget (branch `p38-keep-dots`) · evidence: `import.test.ts` (21), `persistence.test.ts` P-04 (6, 5 mutants), `useStore.test.ts` (replace clears the toast), `e2e/import.spec.ts` (10), `e2e/a11y.spec.ts` (preview) · audit: 17 reported · 10 reproduced · 13 fixed · 5 deferred · `144e12e`, `df9351d`, `9b2d459`
- 2026-11-22 · P-35, P-36 — act from a node: tap a wander → "Toward X" above the log box, "↳ Log next step" logs it in one tap (a typed line is kept and counts as the step), typing logs toward it via a visible chip, Open/×; the selection lasts one log; the list under the graph selects too · first run 1-2-3 on an empty app: a feeling or reason ("feel productive"), one next step ("read a book", it can wait), then see it — one Skip ends it, logging ends it for good · a flaky tab-switch race fixed in e2e (`toHome`) · evidence: `select.test.ts` ×2, `firstRun.test.ts`, `persistence.test.ts` (P-36), `e2e/act-from-node.spec.ts` (9), `e2e/first-run.spec.ts` (7) · audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (Light tier) · `3da27dc`, `e4e0b88`
- 2026-11-22 · P-34, P-37 — the graph is Home (owner D-7): whys, wanders and recent logs fill the first screen, with no threshold (logs alone show as dots, "+ What's it all for?" with "Not now"), staged steps as a quiet line, the summary visible, a list of what's in the picture for keyboard/screen reader/large text; the list moved to a Wanders tab; Graph → Explore; threads are called wanders everywhere you read or hear them · evidence: `e2e/home-is-graph.spec.ts` (50/50 ×5), `overview-home.test.ts`, `persistence.test.ts` ("Not now", 4 mutants red), perf 1.10×, screenshots · audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (Light tier, no audit) · `be7ad65`
- 2026-11-22 · P-33 — graph follow-ups: the newest log's dot is marked so every log visibly lands; Search/Settings fit the header at 280–320 px; whys keep the picture full; an honest, serial perf check (limit 1.25×, a 15 ms-slower mutant reads 1.49×); test-only switch and unused flow-index fields removed; DESIGN.md says what ships · evidence: `overview.test.ts` (28/28 mutants killed), `e2e/home-graph.spec.ts`, `e2e/home-graph-perf.spec.ts`, full suite ×10 = 1410 passed · audit: 10 reported · 10 reproduced · 9 fixed · 1 deferred (200 % zoom: the first crumb ends 6 px under the log box — superseded by the graph-as-Home layout) · `c83282c`
- 2026-11-22 · P-30 — a refresh shows the new version: right after opening, refreshing or returning, a newer version loads by itself (data released first, draft kept); after typing or 10 s the banner asks; one automatic update per version; Settings shows the version and "Check for updates" · evidence: `update.test.ts`, `e2e/update.spec.ts` (9), `e2e/pwa.spec.ts`, `e2e/handoff.spec.ts` update tests ×5 · audit: 0 reported · 0 reproduced · 0 fixed · 0 deferred (light tier: the batch audit runs with P-33, fixed forward) · `fcf7014`
- 2026-11-22 · P-15 — Home opens with a live graph: your threads, recent logs as dots linked to every thread they name (owner: activities as dots), doing → to links as lines, declared whys first, nodes that stay put, "and more" instead of numbers, one accessible summary · evidence: `overview.test.ts` (38, 25/25 mutants killed), `e2e/home-graph.spec.ts` (incl. owner-style logging, perf ≤ 1.10× without the graph), `e2e/a11y.spec.ts`, screenshots · audit: 16 reported · 12 reproduced · 14 fixed · 2 deferred (long-name ellipsis, unused flow-index fields; re-audit of the rework still running — findings fixed forward) · `d2423fe`, `c55e96d`
- 2026-11-22 · P-29 — never locked out by another copy of the app (owner's iPhone report): WebKit's held-file error recognised; a waiting screen that opens by itself; a page holds the data only while visible and takes it back when shown (reloading what other tabs saved, keeping the draft); a page that doesn't hold the data can't change it; Return while reconnecting logs once; take-back never drops unsaved changes · evidence: `opening.test.ts`, `rebase.test.ts`, `field.test.ts`, `persistence.test.ts` (P-29 describes, mutation-checked), `e2e/handoff.spec.ts`, `e2e/storage.spec.ts`, `e2e/a11y.spec.ts` · audit: 49 reported · 34 reproduced · 37 fixed · 12 deferred (4 rounds; a follow-up data item, the cold-start item, accepted edge cases) · `a4a8f7b`, `427e262`…`911588a`
- 2026-11-21 · P-14 — a thread can be marked as what it's for (`declaredAt`, SQLite migration 2, additive; backups stay version 1 and carry it), at most three, a fourth offers a swap, hiding unmarks; plus the owner's no-keyboard-on-touch fix for the bridge · evidence: `whys.test.ts`, `storage.test.ts` (schema 2), `persistence.test.ts` (6 mutants red), `useStore.test.ts`, `e2e/why.spec.ts`, `e2e/bridge.spec.ts`, `e2e/a11y.spec.ts`, upgrade/downgrade probed in Chromium · audit: 14 reported · 9 reproduced · 7 fixed · 7 deferred (four to a new zoom item; Android double announce and coarse-pointer keyboard focus accepted; toast wording) · `04f6760`, `a5032c4` + audit fixes
- 2026-11-21 · P-13, P-24 — after a log with no thread, Home asks "Toward something — or just itself?" (chips, + name it, Just itself; ignoring writes nothing); "Log this" keeps a line you've started and marks it as the step with a removable chip, and never clears a step edited since it was loaded · evidence: `bridge.test.ts`, `useStore.test.ts`, `loadNext.test.ts`, `persistence.test.ts`, `e2e/bridge.spec.ts`, `e2e/log-this.spec.ts`, `e2e/a11y.spec.ts`, screenshots · audit: 14 reported · 9 reproduced · 11 fixed · 3 deferred (iOS toast to a new item; keyboard-on-focus to the owner; two small test gaps) · `ac866f0`, `2a4b039` + audit fixes
- 2026-11-21 · P-01, P-02, P-03 — the browser is asked to keep the data (Settings says whether it promised); renaming to a taken name is refused inline, with Cancel/Esc; `@` works at the cursor and a pick never deletes a typed word · evidence: `persistent.test.ts`, `compose.test.ts`, `domain.test.ts`, `e2e/persistence.spec.ts`, `e2e/mention-caret.spec.ts`, `e2e/editing.spec.ts` · audit: 13 reported · 8 reproduced · 10 fixed · 3 deferred (to new items and the import item) · `e2cdbb1`, `6a35eec`, `845724a` + audit fixes
- 2026-11-21 · Adversarial audits ×2: data-safety, undo, perf (log on Activities 28 s → 0.1 s),
  attach mode, a11y fixes · `5f16188`, `f3dde4b`
- 2026-11-21 · M4 Graph + attach mode · `e746e89`
- 2026-11-21 · M3 Emergence: pull-in, value headers, search · `14e6678`
- 2026-11-21 · M2 Hardening: SQLite, native backups, edit/delete, composer keys, accessibility · `91a6570`
- 2026-11-20 · M1.5 Installable offline PWA, e2e in CI · `7dbabba`, `a3ccbf3`
- 2026-11-20 · M1 Capture: threads, crumbs, activities, settings · `cfdb1e4`

## Cut on purpose

Merge threads, pinning. Don't build them.
- Superseded by B-07 (D-13, 2026-11-23): B-06's remaining slices P-51–P-55, P-59, P-63; P-62
  (quick actions on a node; patch kept at `docs/product/parked/P-62-quick-actions.patch`); P-16,
  P-19 (folded into P-67), P-20, P-21, P-43.
- P-38 (keep log dots) and P-41/P-42 (B-05's link and offer flows): superseded by B-06 revision 12
  (energy shown as heat, no dots; Log face attach; ＋ node; the cold start), 2026-11-22.
(Splitting next steps into hidden "then" pieces was cut here too; **D-5 reversed it** in a narrower
form: one staged step that can hold a smaller step "toward" it — see B-02.)
