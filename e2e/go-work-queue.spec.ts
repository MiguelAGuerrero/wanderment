/**
 * P-117 (owner, 2026-11-28: "I also noticed that there's no queue yet"; chose "Next step of anything", "Field at queue's
 * end", "\"Up next\" heading"; earlier: "allow for one-off tasks", "we only queue up only the leafs"): the work queue on
 * Home. ↑ Queue (My routines, read-only Plan, a call row, the library, an In any order part) puts the step that would be
 * done next — the depth-first leaf — on the queue with its path; a routine not running starts a paused run at the end;
 * pushed again it is said, not duplicated. "Up next" heads the list; the first row not waiting is marked Next (the filled
 * button does it). The list ends with "Add to the queue": Return adds a one-off task (no routine); its Done and Remove
 * have Undo; it moves like any row; taking a part's row off never stops its run. Every line at 390×844 and at 200 %
 * text (195×422).
 *
 * (Storage paths below the page — the journal, the fallback, hand-over, old builds — are in
 * src/storage/persistence.test.ts and src/storage/goldenP117.test.ts.)
 */
import { AxeBuilder } from '@axe-core/playwright';
import { Locator, Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { arrived, exported, goBackup, importBackup, MAYA, openGo, openRoutines, plan, RoutineSpec, RunSpec, settled, startGo, tile } from './goFixture';

const SHOTS = '.polish/current/P-117/shots';
const PAPER = 'rgb(244, 241, 232)';

const TEA: RoutineSpec = { id: 'tea', name: 'Make tea', steps: ['Boil the water', 'Pour'] };
const SHOP: RoutineSpec = { id: 'shop', name: 'Weekly shop', steps: [{ routine: 'proof' }, 'Go to the market'] };
const ROUTINES: RoutineSpec[] = [...MAYA, TEA, SHOP];
/** Oldest started first: Apply to Acme (waiting), Apply to Initech (paused on Tailor the CV). */
const RUNS: RunSpec[] = [
  { id: 'r2', routine: 'apply-acme', at: 1, startedDaysAgo: 3, waitingDaysAgo: 2 },
  { id: 'r1', routine: 'apply', at: 1, startedDaysAgo: 2, reason: 'need the job ad open', status: 'paused' },
];

const HANDS: RoutineSpec = { id: 'hands', name: 'Get better at hands', steps: ['Warm up', { routine: 'any' }, 'Compare'] };
const ANY: RoutineSpec = { id: 'any', name: 'In any order', home: false, steps: [{ routine: 'gesture' }, 'Study the wrist', 'Master copy'] };
const GESTURE: RoutineSpec = { id: 'gesture', name: 'Gesture practice', home: false, steps: ['Draw 10 hands', 'Draw 10 feet'] };
/** Get better at hands inside its In any order block, in the part "Gesture practice" — as P-99 stores it. */
function withBlock(): string {
  const file = JSON.parse(goBackup([HANDS, ANY, GESTURE, TEA], [{ id: 'h', routine: 'hands', at: 1, inner: [{ routine: 'any', at: 0 }, { routine: 'gesture', at: 0 }], status: 'paused' }]));
  for (const id of ['any', 'gesture']) {
    const r = file.data.routines[id];
    r.named = false;
    delete r.home;
    delete r.open;
  }
  file.data.routines.any.any = true;
  return JSON.stringify(file);
}

async function noSerious(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}
/** Targets ≥ 48 px inside the window, text ≥ 16 px, every control's name holding its visible words, one filled button. */
async function rules(scope: Locator) {
  return scope.evaluate((root, paper) => {
    const shown = (e: Element) => {
      const b = e.getBoundingClientRect();
      return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[inert]');
    };
    const controls = [...root.querySelectorAll('button, [role="button"], [role="menuitem"], input, textarea')].filter((e) => shown(e) && !e.hasAttribute('data-sr-close'));
    const name = (e: Element) => e.getAttribute('aria-label') || (e as HTMLElement).innerText || (e as HTMLInputElement).placeholder || '';
    const texts = [...root.querySelectorAll('*')].filter((e) => shown(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()));
    return {
      small: controls.filter((e) => { const b = e.getBoundingClientRect(); return b.width < 47.5 || b.height < 47.5; }).map(name),
      outside: controls.filter((e) => { const b = e.getBoundingClientRect(); return b.left < -0.5 || b.right > innerWidth + 0.5; }).map(name),
      tiny: texts.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => e.textContent!.slice(0, 30)),
      label: controls.filter((e) => { const l = e.getAttribute('aria-label'); const v = ((e as HTMLElement).innerText ?? '').trim().replace(/\s+/g, ' '); return !!l && !!v && !['INPUT', 'TEXTAREA'].includes(e.tagName) && !l.toLowerCase().includes(v.toLowerCase()); }).map(name),
      filled: controls.filter((e) => getComputedStyle(e).backgroundColor === paper && e.getAttribute('aria-disabled') !== 'true').map(name),
      sideways: document.documentElement.scrollWidth > innerWidth,
    };
  }, PAPER);
}
async function expectRules(scope: Locator, filled: string[]) {
  expect(await rules(scope)).toEqual({ small: [], outside: [], tiny: [], label: [], filled, sideways: false });
}

/** Home's work-queue parts. */
const q = (page: Page) => {
  const screen = settled(page, 'home');
  return {
    screen,
    heading: screen.getByRole('heading', { name: 'Up next', level: 2 }),
    rows: screen.getByTestId('go-tile'),
    field: screen.getByRole('textbox', { name: 'Add to the queue', exact: true }),
    resume: screen.getByTestId('go-resume'),
    notice: screen.getByTestId('go-notice'),
    undo: screen.getByTestId('go-notice-undo'),
  };
};
/** Each row: its name, its line (a task has none), and whether it is marked next. */
const rowsNow = (page: Page) =>
  q(page).rows.evaluateAll((els) =>
    els.map((e) => {
      const line = e.querySelector('[data-testid="go-tile-line"]')?.textContent ?? '';
      const next = e.getAttribute('data-next') === 'true';
      const said = (e.getAttribute('aria-label') ?? '').replace(/^Next, /, '');
      return [said.split(', ')[0], line, next ? 'next' : ''].join(' | ');
    }),
  );
const expectRows = (page: Page, want: string[]) => expect.poll(() => rowsNow(page)).toEqual(want);
/** A row's ··· and one of its items, by keyboard. */
async function rowMenu(page: Page, row: Locator, item: string) {
  await row.getByTestId('go-tile-more').focus();
  await page.keyboard.press('Enter');
  const menu = await arrived(page, 'go-tile-menu');
  await menu.getByRole('menuitem', { name: item, exact: true }).click();
  await expect(page.getByTestId('go-tile-menu')).toHaveCount(0);
}
const taskRow = (page: Page, words: string) => settled(page, 'home').locator('[data-testid="go-tile"][data-task="true"]').filter({ has: page.getByText(words, { exact: true }) });

for (const size of [
  { name: '390×844', width: 390, height: 844, shot: '' },
  { name: '200 % text (195×422)', width: 195, height: 422, shot: '-200' },
]) {
  test.describe(`at ${size.name}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: size.width, height: size.height });
    });

    test('"Up next" heads the list; the first row not waiting is marked Next and is what the filled button resumes — a waiting run is never next and shows what it waits for', async ({ page }) => {
      await startGo(page, RUNS, 'home', ROUTINES);
      const h = q(page);
      await expect(h.heading).toBeVisible();
      await expectRows(page, ['Apply to Acme | waiting for a reply from Acme · since ' + (await waitDay(page)) + ' | ', 'Apply to Initech | at Tailor the CV | next']);
      const acme = tile(page, 'Apply to Acme');
      const initech = tile(page, 'Apply to Initech');
      await expect(acme.getByTestId('go-tile-next')).toHaveCount(0);
      await expect(initech.getByTestId('go-tile-next')).toHaveText('Next');
      await expect(initech.getByTestId('go-tile-body')).toHaveAccessibleName(/^Resume Apply to Initech, .*, Next$/);
      // The heading is above the list, the list above the field.
      const [hb, lb, fb] = await Promise.all([h.heading.boundingBox(), h.screen.getByTestId('go-queue').boundingBox(), h.field.boundingBox()]);
      expect(hb!.y + hb!.height).toBeLessThanOrEqual(lb!.y + 1);
      expect(lb!.y + lb!.height).toBeLessThanOrEqual(fb!.y + 1);
      await expect(h.resume).toHaveText('Resume Tailor the CV');
      await expectRules(h.screen, ['Resume Tailor the CV']);
      await noSerious(page);
      await page.screenshot({ path: `${SHOTS}/up-next${size.shot}.png`, fullPage: true });
      await h.resume.click();
      await expect(settled(page, 'runner').getByTestId('go-note')).toContainText('Tailor the CV');
    });

    test('"Add to the queue": Return adds a one-off task at the end, belonging to no routine; Done takes it off with Undo; Edit words and Remove (Undo) on its ···; it moves like any row; all of it survives a reload', async ({ page }) => {
      await startGo(page, [RUNS[1]], 'home', ROUTINES);
      const h = q(page);
      await expect(h.field).toHaveAttribute('placeholder', 'Add a task');
      await h.field.fill('Buy milk');
      await page.keyboard.press('Enter');
      await expect(h.notice).toContainText('Added “Buy milk”');
      await expect(h.field).toHaveValue('');
      await expect(h.field).toBeFocused();
      await h.field.fill('Post the letter');
      await page.keyboard.press('Enter');
      await expectRows(page, ['Apply to Initech | at Tailor the CV | next', 'Buy milk |  | ', 'Post the letter |  | ']);
      const milk = taskRow(page, 'Buy milk');
      await expect(milk).toHaveAccessibleName('Buy milk, a task');
      await expect(milk.getByRole('button', { name: 'Done Buy milk', exact: true })).toBeVisible();
      await expect(milk.getByTestId('go-tile-resume')).toHaveCount(0);
      await expectRules(h.screen, ['Resume Tailor the CV']);
      await noSerious(page);
      await page.screenshot({ path: `${SHOTS}/tasks${size.shot}.png`, fullPage: true });
      // Moves like any row: ··· Move up.
      await rowMenu(page, taskRow(page, 'Post the letter'), 'Move up: Post the letter');
      await expect(h.notice).toContainText('Moved “Post the letter” up');
      await expectRows(page, ['Apply to Initech | at Tailor the CV | next', 'Post the letter |  | ', 'Buy milk |  | ']);
      // Edit words.
      await rowMenu(page, milk, 'Edit words: Buy milk');
      const sheet = page.getByTestId('go-task-sheet');
      await expect(sheet.getByRole('textbox', { name: 'The task’s words' })).toHaveValue('Buy milk');
      await sheet.getByRole('textbox').fill('Buy oat milk');
      await expectRules(sheet, ['Keep']);
      await sheet.getByRole('button', { name: 'Keep', exact: true }).click();
      await expect(h.notice).toContainText('Changed “Buy milk”');
      const oat = taskRow(page, 'Buy oat milk');
      // Done, then Undo.
      await oat.getByRole('button', { name: 'Done Buy oat milk', exact: true }).click();
      await expect(h.notice).toContainText('Done: “Buy oat milk”');
      await expect(oat).toHaveCount(0);
      await h.undo.click();
      await expect(oat).toHaveCount(1);
      // Remove, then Undo.
      await rowMenu(page, taskRow(page, 'Post the letter'), 'Remove Post the letter');
      await expect(h.notice).toContainText('Removed “Post the letter”');
      await expect(taskRow(page, 'Post the letter')).toHaveCount(0);
      await h.undo.click();
      await expectRows(page, ['Apply to Initech | at Tailor the CV | next', 'Post the letter |  | ', 'Buy oat milk |  | ']);
      // Never on My routines.
      const r = await openRoutines(page);
      await expect(r.names).not.toContainText(['Buy oat milk']);
      expect(await r.names.allTextContents()).not.toContain('Post the letter');
      await page.reload();
      await expect(settled(page, 'routines')).toBeVisible();
      await openGo(page);
      await expectRows(page, ['Apply to Initech | at Tailor the CV | next', 'Post the letter |  | ', 'Buy oat milk |  | ']);
    });

    test('a task at the top is next: the filled button is its Done (with Undo)', async ({ page }) => {
      await startGo(page, [], 'home', ROUTINES);
      const h = q(page);
      await h.field.fill('Water the plants');
      await page.keyboard.press('Enter');
      await expect(h.resume).toHaveText('Done Water the plants');
      await expect(taskRow(page, 'Water the plants').getByTestId('go-tile-next')).toHaveText('Next');
      await expectRules(h.screen, ['Done Water the plants']);
      await h.resume.click();
      await expect(h.notice).toContainText('Done: “Water the plants”');
      await expect(h.rows).toHaveCount(0);
      await h.undo.click();
      await expect(h.rows).toHaveCount(1);
    });

    test('↑ Queue on My routines: a routine not running goes on the queue at the end, at its step — paused, the run that was running still running; pushed again it is said and not duplicated', async ({ page }) => {
      await startGo(page, RUNS, 'home', ROUTINES);
      const r = await openRoutines(page);
      await r.more('Make tea').click();
      const menu = await arrived(page, 'go-routine-menu');
      const item = menu.getByRole('menuitem', { name: 'Queue Make tea', exact: true });
      await expect(item).toHaveText('Queue');
      expect((await item.boundingBox())!.height).toBeGreaterThanOrEqual(47.5);
      await item.click();
      await expect(r.notice).toContainText('Added “Make tea” to Up next');
      await r.more('Make tea').click();
      await (await arrived(page, 'go-routine-menu')).getByRole('menuitem', { name: 'Queue Make tea', exact: true }).click();
      await expect(r.notice).toContainText('“Make tea” is already in Up next');
      await r.home.click();
      await expectRows(page, ['Apply to Acme | waiting for a reply from Acme · since ' + (await waitDay(page)) + ' | ', 'Apply to Initech | at Tailor the CV | next', 'Make tea | at Boil the water | ']);
      await expect(tile(page, 'Make tea')).toHaveAttribute('data-state', 'paused');
      // Pushing is not running: the filled button still resumes the next row.
      await expect(q(page).resume).toHaveText('Resume Tailor the CV');
      const data = await exported(page);
      const pushed = Object.values(data.runs).find((x) => x.routineId === 'tea')!;
      expect(pushed.status).toBeUndefined();
    });

    test('↑ Queue from read-only Plan (no Edit): the routine’s ··· and a call row’s ··· — each the depth-first leaf, with its path', async ({ page }) => {
      await startGo(page, [], 'home', ROUTINES);
      // A routine whose first step is a call: its leaf is inside the call.
      await page.goto('./go/routine/shop');
      const p = plan(page);
      await expect(settled(page, 'plan')).toBeVisible();
      await expect(page.getByTestId('go-plan-cancel')).toHaveCount(0);
      await settled(page, 'plan').getByRole('button', { name: 'More for Weekly shop', exact: true }).click();
      await page.getByRole('menuitem', { name: 'Queue Weekly shop', exact: true }).click();
      await expect(settled(page, 'plan').getByTestId('go-notice')).toContainText('Added “Weekly shop” to Up next');
      // A call row's ··· (read-only Plan has no step ···; a call's holds ↑ Queue).
      await page.goto('./go/routine/apply');
      await expect(p.title).toHaveText('Apply to Initech');
      const more = settled(page, 'plan').getByRole('button', { name: 'More for Proofread out loud', exact: true });
      await expectRules(settled(page, 'plan'), ['Start']);
      await more.click();
      await page.getByRole('menuitem', { name: 'Queue Proofread out loud', exact: true }).click();
      await expect(settled(page, 'plan').getByTestId('go-notice')).toContainText('Added “Proofread out loud” to Up next');
      // Still read-only: nothing was a draft.
      await expect(page.getByTestId('go-plan-cancel')).toHaveCount(0);
      await openGo(page);
      await expectRows(page, ['Weekly shop | at Read it aloud once | next', 'Proofread out loud | at Read it aloud once | ']);
      await expect(tile(page, 'Weekly shop').getByTestId('go-tile-path')).toHaveText('Weekly shop › Proofread out loud');
      await page.screenshot({ path: `${SHOTS}/pushed${size.shot}.png`, fullPage: true });
      await q(page).resume.click();
      await expect(settled(page, 'runner').getByTestId('go-note')).toContainText('Read it aloud once');
    });

    test('↑ Queue on a library row’s preview: the method copied (with what it calls) and queued, one Undo', async ({ page }) => {
      await startGo(page, [], 'home', ROUTINES);
      await openRoutines(page);
      const screen = settled(page, 'routines');
      await screen.getByRole('tab', { name: 'Library', exact: true }).click();
      await screen.getByTestId('go-lib-row').filter({ has: page.getByTestId('go-lib-name').getByText('Recall before you look', { exact: true }) }).click();
      const sheet = page.getByTestId('go-lib-sheet');
      await expect(sheet).toHaveAttribute('data-moving', 'false');
      await expectRules(sheet, ['Copy Recall before you look']);
      await sheet.getByRole('button', { name: 'Queue Recall before you look', exact: true }).click();
      await expect(page.getByTestId('go-lib-sheet')).toHaveCount(0);
      await expect(screen.getByTestId('go-notice')).toContainText('Copied and added “Recall before you look” to Up next');
      await screen.getByTestId('go-routines-home').click();
      await expectRows(page, ['Recall before you look | at Put {material} out of sight | next']);
    });

    test('↑ Queue on an In any order part (the tree): a row of its own at the end, at its leaf; taken off, its run stays exactly as it was; Resume takes it up there', async ({ page }) => {
      await openGo(page);
      await importBackup(page, withBlock());
      await openGo(page);
      await expectRows(page, ['Get better at hands | Gesture practice · at Draw 10 hands | next']);
      await rowMenu(page, tile(page, 'Get better at hands'), 'In any order: where every part of Get better at hands stands');
      const sheet = page.getByTestId('go-parts-sheet');
      await expect(sheet).toHaveAttribute('data-moving', 'false');
      await expect(sheet.getByTestId('go-part-queue')).toHaveCount(2);
      await expectRules(sheet, []);
      await sheet.getByRole('button', { name: 'Queue Study the wrist', exact: true }).click();
      await expect(page.getByTestId('go-parts-sheet')).toHaveCount(0);
      const h = q(page);
      await expect(h.notice).toContainText('Added “Study the wrist” to Up next');
      await expectRows(page, ['Get better at hands | Gesture practice · at Draw 10 hands | next', 'Get better at hands | Study the wrist · at Study the wrist | ']);
      const partRow = h.screen.locator('[data-testid="go-tile"][data-part]:not([data-part=""])');
      await expect(partRow.getByTestId('go-tile-path')).toHaveText('Get better at hands › In any order');
      await expectRules(h.screen, ['Resume Draw 10 hands']);
      await noSerious(page);
      await page.screenshot({ path: `${SHOTS}/part${size.shot}.png`, fullPage: true });
      // Again: said, not duplicated.
      await rowMenu(page, tile(page, 'Get better at hands').first(), 'In any order: where every part of Get better at hands stands');
      await page.getByTestId('go-parts-sheet').getByRole('button', { name: 'Queue Study the wrist', exact: true }).click();
      await expect(h.notice).toContainText('“Study the wrist” is already in Up next');
      await expect(h.rows).toHaveCount(2);
      // Taken off: the run's own row is as it was.
      const before = (await exported(page)).runs.h;
      await openGo(page);
      await rowMenu(page, partRow, 'Take Study the wrist off Up next');
      await expect(h.notice).toContainText('Took “Study the wrist” off Up next');
      await expectRows(page, ['Get better at hands | Gesture practice · at Draw 10 hands | next']);
      // Its Undo puts the row back; taken off again for the record below.
      await h.undo.click();
      await expect(h.rows).toHaveCount(2);
      await rowMenu(page, partRow, 'Take Study the wrist off Up next');
      await expect(h.rows).toHaveCount(1);
      const after = (await exported(page)).runs.h as Record<string, unknown>;
      const { queued: _q, ...was } = before as Record<string, unknown>;
      expect(after).toEqual(was);
      await openGo(page);
      // Pushed again, and Resumed from its own row: the runner, in that part.
      await rowMenu(page, tile(page, 'Get better at hands').first(), 'In any order: where every part of Get better at hands stands');
      await page.getByTestId('go-parts-sheet').getByRole('button', { name: 'Queue Study the wrist', exact: true }).click();
      await partRow.getByTestId('go-tile-resume').click();
      await expect(settled(page, 'runner').getByTestId('go-note')).toContainText('Study the wrist');
    });
  });
}

/** How "since" reads for a wait two days old (a day's name). */
async function waitDay(page: Page): Promise<string> {
  return page.evaluate(() => new Date(Date.now() - 2 * 864e5).toLocaleDateString('en-GB', { weekday: 'long' }));
}
