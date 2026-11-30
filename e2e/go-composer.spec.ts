/**
 * P-114 (B-19 slice 1, the owner: "a proper on boarding process … a composer of sorts guide you through a set up of a
 * routine"): New's sheet offers five starts — the library's templates — and the composer asks Make it's and Work it
 * out's questions one at a time, the routine growing beneath; it ends in Plan in Edit (P-115), the answers an unsaved
 * draft, with "Made “<name>”" and one Undo. Each *Done when* line of slice 1 is a test here (marked "Done when N"), at
 * 390 × 844 and at 195 × 422 (a 390 px phone at 200 %). Expected values come from B-19 (journeys 1, 2, 2a, 4, 5, its
 * "Answered by the owner"), the UI audit (.polish/current/P-114/ui-audit.md) and DESIGN.md — never from running the code.
 *
 * P-116 (B-19 slice 2): Learn it, Find out and Decide ask their questions, with Journey 3's plain follow-ups; each of its
 * *Done when* lines is a test below (marked "P-116 Done when N"), at both sizes.
 *
 * P-118: New and the composer are one full-screen step wizard (first screen, one question per screen, a review with
 * "Open in Plan"); the lines changed for it are marked "(P-118, rewritten: …)". Its own *Done when* lines are in
 * e2e/go-wizard.spec.ts. Both specs also run as an iPhone with touch (playwright.config.ts, project "iphone").
 */
import { AxeBuilder } from '@axe-core/playwright';
import { Locator, Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { arrived, exported, home, openGo, openRoutines, plan, routines, RoutineSpec, runner, savePlan, settled, startGo, startThing } from './goFixture';

const PAPER = 'rgb(244, 241, 232)';
const MORNING: RoutineSpec = { id: 'morning', name: 'Morning pages', steps: ['Brew coffee', 'Write three pages'] };
const STARTS = [
  ['Work it out', 'figure it out as you go'],
  ['Make it', 'something to build or finish'],
  ['Learn it', 'something to get better at'],
  ['Find out', 'a question to answer'],
  ['Decide', 'a choice to make'],
];

async function noSerious(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  expect(serious, serious.join('\n')).toEqual([]);
}

/** DESIGN.md's sizes on what is in front: every control ≥ 48 × 48 and inside the window, every text ≥ 16 px, words never cut sideways, one filled button. */
async function expectSizes(page: Page, scope: Locator, filled: number) {
  const found = await scope.evaluate(
    (root, paper) => {
      const shown = (e: Element) => {
        const b = e.getBoundingClientRect();
        return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[inert]');
      };
      const controls = [...root.querySelectorAll('button, [role="button"], input, textarea, a[href]')].filter(shown);
      const name = (e: Element) => e.getAttribute('aria-label') || (e as HTMLElement).innerText || '';
      const small = controls.filter((e) => { const b = e.getBoundingClientRect(); return b.width < 47.5 || b.height < 47.5; }).map((e) => `${name(e)} ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`);
      const outside = controls.filter((e) => { const b = e.getBoundingClientRect(); return b.left < -0.5 || b.right > innerWidth + 0.5; }).map(name);
      const texts = [...root.querySelectorAll('*')].filter((e) => shown(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()));
      const tiny = texts.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => e.textContent!.slice(0, 30));
      // Words cut sideways: a text or a field whose words are wider than its box.
      const cut = [...texts.filter((e) => (e as HTMLElement).clientWidth > 1), ...controls.filter((e) => e.tagName === 'TEXTAREA' || e.tagName === 'INPUT')].filter((e) => (e as HTMLElement).scrollWidth > (e as HTMLElement).clientWidth + 1).map((e) => (e.textContent || (e as HTMLInputElement).value || '').slice(0, 30));
      const filledOnes = controls.filter((e) => getComputedStyle(e).backgroundColor === paper && e.getAttribute('aria-disabled') !== 'true').map(name);
      return { small, outside, tiny, cut, filled: filledOnes };
    },
    PAPER,
  );
  expect(found.small, 'targets under 48 px').toEqual([]);
  expect(found.outside, 'controls outside the window').toEqual([]);
  expect(found.tiny, 'text under 16 px').toEqual([]);
  expect(found.cut, 'words cut off').toEqual([]);
  expect(found.filled, 'filled buttons').toHaveLength(filled);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

const sheetOf = (page: Page) => {
  const sheet = page.getByTestId('go-new-sheet');
  return {
    sheet,
    field: sheet.getByTestId('go-new-name'),
    starts: sheet.getByTestId('go-new-start'),
    start: (key: string) => sheet.locator(`[data-testid="go-new-start"][data-start="${key}"]`),
    marked: sheet.locator('[data-testid="go-new-start"][data-marked="true"]'),
    scratch: sheet.getByTestId('go-new-plan'),
    taken: sheet.getByTestId('go-new-taken'),
  };
};
async function openNew(page: Page) {
  await home(page).newBtn.click();
  await arrived(page, 'go-new-sheet');
  return sheetOf(page);
}
const composer = (page: Page) => {
  const screen = settled(page, 'compose' as never);
  return {
    screen,
    title: screen.getByTestId('go-compose-name'), // (P-118, rewritten: was the H1 — the wizard's H1 is "New routine"; the routine's name is the line above the question.)
    question: screen.getByTestId('go-compose-question'),
    choice: (label: string) => screen.getByTestId('go-compose-choice').filter({ hasText: label }),
    field: screen.getByTestId('go-compose-field'),
    go: screen.getByTestId('go-compose-continue'),
    skip: screen.getByTestId('go-compose-skip'),
    out: screen.getByTestId('go-compose-out'),
    words: screen.getByTestId('go-compose-words'), // (P-118, rewritten: "So far" is the review screen now — its rows.)
    open: screen.getByTestId('go-compose-open'),
    said: screen.getByTestId('go-compose-said'),
  };
};
/** Typed, then a start chosen: the composer on its first question. */
async function compose(page: Page, typed: string, start: 'make' | 'work' | 'learn' | 'find' | 'decide') {
  const s = await openNew(page);
  await s.field.fill(typed);
  await s.start(start).click();
  await expect(composer(page).question).toBeVisible();
  return composer(page);
}
/** P-118: the last question answered (or Skip the rest) lands on the review; its Open in Plan is Plan in Edit, as the composer ended. */
async function openInPlan(page: Page) {
  const c = composer(page);
  await expect(c.open).toBeVisible();
  await c.open.click();
}
/** The routine stored under `name` (from the export), with its for each blocks' kept lists. */
async function storedRoutine(page: Page, name: string) {
  const data = await exported(page);
  const r = Object.values(data.routines).find((x) => x.words === name)!;
  const blocks = (r?.items ?? []).flatMap((i) => (i.ref && data.routines[i.ref]?.named === false ? [data.routines[i.ref]] : []));
  return { r, data, kept: blocks.map((b) => (b.each as { kept?: string[] } | undefined)?.kept).filter(Boolean) };
}
type Stored = Awaited<ReturnType<typeof exported>>;
/** Every sequence the routine holds (its blocks and parts, all the way down — never another routine), each once. */
function bodyOf(data: Stored, id: string) {
  const out: Stored['routines'][string][] = [];
  const walk = (x: string) => {
    for (const i of data.routines[x]?.items ?? []) {
      const sub = i.ref ? data.routines[i.ref] : undefined;
      if (sub && sub.named === false && !out.includes(sub)) {
        out.push(sub);
        walk(sub.id);
      }
    }
  };
  walk(id);
  return out;
}
/** P-116: the routine as stored — its In any order parts by name, its kept lists, and every step's words inside it. */
async function storedBody(page: Page, name: string) {
  const { r, data } = await storedRoutine(page, name);
  const body = bodyOf(data, r.id);
  const anyRows = body.filter((b) => (b as { any?: boolean }).any).flatMap((b) => b.items ?? []);
  return {
    r,
    data,
    parts: anyRows.map((i) => data.routines[i.ref!]?.words),
    kept: body.map((b) => (b.each as { kept?: string[] } | undefined)?.kept).filter(Boolean),
    steps: [r, ...body].flatMap((b) => (b.items ?? []).flatMap((i) => (i.text !== undefined ? [i.text] : []))),
    calls: [r, ...body].flatMap((b) => (b.items ?? []).flatMap((i) => (i.ref && data.routines[i.ref]?.named !== false ? [i as typeof i & { with?: unknown[] }] : []))),
  };
}

for (const size of [
  { width: 390, height: 844, label: '390 × 844' },
  { width: 195, height: 422, label: '195 × 422 (200 %)' },
]) {
  test.describe(`P-114 the composer, at ${size.label}`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    test('New: the question as its label, five starts with their lines; nothing marked for words it does not know — Work it out is the filled start (Done when 4); Return takes it', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      const s = await openNew(page);
      await expect(s.sheet.getByTestId('go-new-ask')).toHaveText('What do you want to do?');
      await expect(s.field).toHaveAccessibleName('What do you want to do?');
      await expect(s.field).toHaveAttribute('placeholder', 'e.g. learn to play piano'); // (P-118, rewritten: was 'learn to play piano' — it read like typed words.)
      await expect(s.field).toBeFocused();
      await expect(s.starts).toHaveCount(5);
      for (const [i, [label, line]] of STARTS.entries()) await expect(s.starts.nth(i)).toHaveText(`${label} ${line}`);
      // Nothing typed: nothing can be made (every start and Start from scratch unavailable — P-118: said so, aria-disabled, and still answering a tap: e2e/go-wizard.spec.ts).
      for (let i = 0; i < 5; i++) await expect(s.starts.nth(i)).toBeDisabled();
      await expect(s.scratch).toBeDisabled();
      // Words it does not recognise: none of the four is marked; Work it out is the one filled button.
      await s.field.fill('a zine about my street');
      await expect(s.marked).toHaveCount(1);
      await expect(s.marked).toHaveAttribute('data-start', 'work');
      await expect(s.start('work')).toHaveAccessibleName('Work it out, figure it out as you go, suggested');
      await expect(s.start('make')).toHaveAccessibleName('Make it, something to build or finish');
      expect(await s.start('work').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(PAPER);
      for (const k of ['make', 'learn', 'find', 'decide']) expect(await s.start(k).evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe(PAPER);
      await expectSizes(page, s.sheet, 1);
      await noSerious(page);
      // Recognised words mark their start (it only fills the button: nothing is made).
      for (const [typed, key] of [
        ['learn to play piano', 'learn'],
        ['why my mixes sound thin', 'find'],
        ['whether to take the contract job', 'decide'],
        ['make a zine', 'make'],
      ]) {
        await s.field.fill(typed);
        await expect(s.marked).toHaveAttribute('data-start', key);
      }
      await expect(page).toHaveURL(/\/go\/new$/); // (P-118, rewritten: was /go — New is a screen of its own; nothing made, still on it.)
      // Return takes the filled start (UI audit 2).
      await s.field.fill('make a zine');
      await s.field.press('Enter');
      await expect(composer(page).title).toHaveText('Make a zine');
    });

    test('Make it: a sentence and a start make a routine named from it, its lists holding the answers verbatim (Done when 1); "my" reads "your" in the question while the routine keeps "my" (Done when 5); it ends in Plan, in Edit, with one Undo', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      const c = await compose(page, 'a zine about my street', 'make');
      await expect(c.title).toHaveText('Make a zine about my street');
      await expect(c.question).toHaveText('What is the zine about your street for?');
      await expect(c.field).toHaveAccessibleName('What is the zine about your street for?');
      await expect(c.field).toBeFocused();
      // (P-118, rewritten: was "So far" under the question, in the library's words — it is the review screen now, checked there.)
      await expect(c.words).toHaveCount(0);
      await expect(c.screen.getByRole('button', { name: /^(Next|Done|Start)/ })).toHaveCount(0);
      await expectSizes(page, c.screen, 1);
      await noSerious(page);
      await c.field.fill('so neighbours notice the street');
      await c.go.click();
      await expect(c.question).toHaveText('How will you know it’s done?');
      await expect(c.said).toHaveText('Added “so neighbours notice the street”'); // (P-118, rewritten: the answer as the first step is checked on the review.)
      await c.field.fill('12 pages\nprinted\nleft at five doors');
      await c.go.click();
      await expect(c.question).toHaveText('What are a few ways you could make it?');
      await expect(c.said).toHaveText('Added 3 things done means');
      await c.field.fill('photocopy\nrisograph\nhand-drawn');
      await expectSizes(page, c.screen, 1);
      await c.go.click();
      // (P-116, rewritten: was straight to Plan — the ways are a list, so the plain follow-up comes first; Try each keeps them.)
      await expect(c.question).toHaveText('Try each of these, or pick one now?');
      await c.choice('Try each').click();
      // (P-118, rewritten: was Plan at once — the review first: the answers in the routine, in plain words; then Open in Plan.)
      await expect(c.words.first()).toHaveText('so neighbours notice the street');
      await expect(c.words.filter({ hasText: /^photocopy$/ })).toHaveCount(1);
      await openInPlan(page);
      // Plan, in Edit, the answers an unsaved draft; "Made “…”" with its Undo.
      const p = plan(page);
      await expect(p.title).toHaveText('Make a zine about my street');
      await expect(p.save).toBeVisible();
      await expect(p.cancel).toBeVisible();
      await expect(p.notice).toContainText('Made “Make a zine about my street”');
      await expect(p.undo).toBeVisible();
      await expect(p.screen.getByText('photocopy', { exact: true })).toBeVisible();
      // Saved, the lists hold the answers exactly as typed.
      await savePlan(page);
      const { r, kept } = await storedRoutine(page, 'Make a zine about my street');
      expect(r.items![0].text).toBe('so neighbours notice the street');
      expect(kept).toEqual([['photocopy', 'risograph', 'hand-drawn']]);
      const withs = JSON.stringify(r.items);
      for (const line of ['12 pages', 'printed', 'left at five doors']) expect(withs).toContain(line);
    });

    test('a second question carries a short first answer and falls back to "it" for a long one or a list (Done when 5)', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      let c = await compose(page, 'a zine about every single house on my long street', 'make');
      await expect(c.question).toHaveText('What is it for?');
      await c.out.click();
      c = await compose(page, 'a zine and a poster', 'make');
      await expect(c.question).toHaveText('What is it for?');
      await c.out.click();
      c = await compose(page, 'my portfolio', 'make');
      await expect(c.question).toHaveText('What is your portfolio for?');
      await expect(c.title).toHaveText('Make my portfolio');
    });

    test('Skip the rest at any question leaves a valid routine — Plan in Edit, Save, Start (Done when 2)', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      // At the first question, nothing answered.
      let c = await compose(page, 'a quilt', 'make');
      await c.skip.click();
      await openInPlan(page); // (P-118, rewritten: Skip the rest is the review, then Open in Plan.)
      let p = plan(page);
      await expect(p.title).toHaveText('Make a quilt');
      await expect(p.save).toBeVisible();
      await savePlan(page);
      await p.forward.click();
      await expect(runner(page).words).toHaveText('State who it is for and what it should do for them');
      await runner(page).pause.click();
      await page.getByTestId('go-pause-confirm').click();
      // At the second, with words typed there and not yet Continued: they are kept (UI audit 4).
      c = await compose(page, 'redo my CV', 'work');
      await expect(c.question).toHaveText('What’s the first small step?');
      await c.field.fill('list my last three jobs');
      await c.go.click();
      await expect(c.question).toHaveText('What comes after that, if you know?');
      await c.field.fill('pick a template');
      await c.skip.click();
      await openInPlan(page); // (P-118, rewritten: Skip the rest is the review, then Open in Plan.)
      p = plan(page);
      await expect(p.title).toHaveText('Redo my CV');
      await expect(p.screen.getByText('list my last three jobs', { exact: true })).toBeVisible();
      await expect(p.screen.getByText('pick a template', { exact: true })).toBeVisible();
      await savePlan(page);
      const { kept } = await storedRoutine(page, 'Redo my CV');
      expect(kept).toEqual([['list my last three jobs', 'pick a template']]);
    });

    test('Start from scratch makes an empty routine exactly as New did (Done when 3); a name in use is refused for a start, in words', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      // The fixture's own New: the name, then the button that was Plan — the empty routine, its Plan, "Undo New".
      await startThing(page, 'Water the plants');
      expect((await storedRoutine(page, 'Water the plants')).r.items ?? []).toEqual([]);
      await openGo(page);
      // A name in use: Start from scratch opens that routine's Plan, as New always did; a start refuses it.
      let s = await openNew(page);
      await expect(s.scratch).toHaveText('Start from scratch');
      await s.field.fill('Morning pages');
      await s.start('work').click();
      await expect(s.taken).toHaveText('! A routine already uses that name');
      await expect(page.getByTestId('go-new-sheet')).toBeVisible();
      await s.scratch.click();
      await expect(plan(page).title).toHaveText('Morning pages');
      expect(Object.values((await exported(page)).routines).filter((r) => r.named !== false).map((r) => r.words).sort()).toEqual(['Morning pages', 'Water the plants']);
      await openGo(page);
      s = await openNew(page);
      await expect(s.scratch).toHaveAccessibleName('Start from scratch');
    });

    test('⌂ Home mid-way leaves the routine as built so far (Plan reopens in Edit with it); its one Undo takes it away', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      const c = await compose(page, 'a zine', 'make');
      await c.field.fill('for the street');
      await c.go.click();
      await c.field.fill('printed');
      await c.out.click();
      const h = home(page);
      await expect(h.notice).toContainText('Made “Make a zine”');
      const r = await openRoutines(page);
      await expect(r.row('Make a zine')).toHaveCount(1);
      await r.row('Make a zine').click();
      const p = plan(page);
      await expect(p.save).toBeVisible();
      await expect(p.screen.getByText('for the street', { exact: true })).toBeVisible();
      // Its Undo (the routine's menu): the routine goes whole.
      await openGo(page);
      const again = await compose(page, 'a kite', 'make');
      await again.skip.click();
      await openInPlan(page); // (P-118, rewritten: Skip the rest is the review, then Open in Plan.)
      await expect(plan(page).notice).toContainText('Made “Make a kite”');
      await plan(page).undo.click();
      await expect(settled(page, 'home')).toBeVisible();
      expect(Object.values((await exported(page)).routines).some((x) => x.words === 'Make a kite')).toBe(false);
    });

    test('Cancel in Plan discards the answers and keeps the template’s steps', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      const c = await compose(page, 'a zine', 'make');
      await c.field.fill('for the street');
      await c.go.click();
      await c.skip.click();
      await openInPlan(page); // (P-118, rewritten: Skip the rest is the review, then Open in Plan.)
      const p = plan(page);
      await expect(p.cancel).toBeVisible();
      await p.cancel.click();
      await expect(p.edit).toBeVisible();
      expect((await storedRoutine(page, 'Make a zine')).r.items![0].text).toBe('State who it is for and what it should do for them');
    });

    test('the composer cannot be reached from the runner, and is not remembered: its address opens the routine’s Plan (Done when 6)', async ({ page }) => {
      await startGo(page, [{ id: 'r1', routine: 'morning', status: 'running' }], 'runner', [MORNING, { id: 'tea', name: 'Make tea', steps: ['Boil water'] }]);
      const r = runner(page);
      await expect(r.words).toHaveText('Brew coffee');
      await r.note.click();
      await expect(r.panel).toBeVisible();
      for (const words of ['Continue', 'Skip the rest', 'Start from scratch', 'Work it out', 'Make it']) await expect(page.getByRole('button', { name: words, exact: true })).toHaveCount(0);
      await expect(page.locator('a[href*="compose"]')).toHaveCount(0);
      // Opened by its address (a reload, a link): the routine's Plan — never the composer. (Paused first: with a run
      // running, the app opens on the runner whatever the address.)
      await page.keyboard.press('Escape');
      await r.pause.click();
      await page.getByTestId('go-pause-confirm').click();
      await expect(settled(page, 'home')).toBeVisible();
      await page.goto('./go/compose/tea');
      await expect(plan(page).title).toHaveText('Make tea');
      await expect(page.getByTestId('go-compose-question')).toHaveCount(0);
    });

    test('a reload mid-way: Plan in Edit with what was built so far (nothing asked twice)', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      const c = await compose(page, 'redo my CV', 'work');
      await c.field.fill('list my last three jobs');
      await c.go.click();
      await expect(c.question).toHaveText('What comes after that, if you know?');
      await page.reload();
      const p = plan(page);
      await expect(p.title).toHaveText('Redo my CV');
      await expect(p.save).toBeVisible();
      await expect(p.screen.getByText('list my last three jobs', { exact: true })).toBeVisible();
    });

    test('from My routines: its way out goes back there, and Plan’s too', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      const list = await openRoutines(page);
      await list.newBtn.click();
      const s = sheetOf(page);
      await s.field.fill('redo my CV');
      await s.start('work').click();
      const c = composer(page);
      await expect(c.out).toHaveAccessibleName('Close'); // (P-118, rewritten: was "Back to My routines" — the wizard's ✕, top-left, goes back there.)
      await c.out.click();
      await expect(routines(page).row('Redo my CV')).toHaveCount(1);
      await expect(routines(page).notice).toContainText('Made “Redo my CV”');
    });

    // ───────── P-116 (B-19 slice 2) ─────────

    test('P-116 Done when 1: Learn it asks its questions, the second carrying a short subject; its answers are the routine’s, verbatim', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      const c = await compose(page, 'drawing hands', 'learn');
      await expect(c.title).toHaveText('Learn drawing hands');
      await expect(c.question).toHaveText('What do you want to be able to do?');
      await expect(c.field).toHaveAccessibleName('What do you want to be able to do?');
      await expect(c.field).toBeFocused();
      await expectSizes(page, c.screen, 1);
      await c.field.fill('draw a hand from memory');
      await c.go.click();
      await expect(c.question).toHaveText('What parts of drawing hands could you practise on their own?');
      await c.field.fill('proportions\nfingers'); // (P-118, rewritten: the aim as the first step is checked on the review.)
      await c.go.click();
      await expect(c.said).toHaveText('Added 2 parts');
      await expect(c.question).toHaveText('Is that all of them, or will you find more as you go?');
      await c.choice('I’ll find more').click();
      await expect(c.question).toHaveText('Is there anything to study as well?');
      await c.field.fill('anatomy of the hand');
      await c.go.click();
      // (P-118, rewritten: was Plan at once — the review first, then Open in Plan.)
      await expect(c.words.first()).toHaveText('draw a hand from memory');
      await openInPlan(page);
      const p = plan(page);
      await expect(p.title).toHaveText('Learn drawing hands');
      await expect(p.save).toBeVisible();
      await expect(p.notice).toContainText('Made “Learn drawing hands”');
      await savePlan(page);
      const b = await storedBody(page, 'Learn drawing hands');
      expect(b.r.items![0].text).toBe('draw a hand from memory');
      expect(b.parts).toEqual(['Practise', 'Study', 'Use it']);
      expect(b.kept).toEqual([['proportions', 'fingers'], ['anatomy of the hand'], []]);
    });

    test('P-116 Done when 2: the follow-up “Is that all of them, or will you find more as you go?” — I’ll find more adds the step that adjusts the list; That’s all does not', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      const ADJUST = 'Add what you still can’t do, from {faults}';
      for (const [typed, label, adjusts] of [
        ['drawing hands', 'I’ll find more', true],
        ['the guitar', 'That’s all', false],
      ] as const) {
        const c = await compose(page, typed, 'learn');
        await c.go.click();
        await c.field.fill('chords\nstrumming');
        await c.go.click();
        await expect(c.question).toHaveText('Is that all of them, or will you find more as you go?');
        // Two answers, outlined, the first focused; no field and no Continue — nothing is filled (UI audit 4: a quick
        // second tap where Continue was answers nothing).
        await expect(c.screen.getByTestId('go-compose-choice')).toHaveText(['That’s all', 'I’ll find more']);
        await expect(c.choice('That’s all')).toBeFocused();
        await expect(c.screen.getByRole('group', { name: 'Is that all of them, or will you find more as you go?' })).toBeVisible();
        await expect(c.field).toHaveCount(0);
        await expect(c.go).toHaveCount(0);
        await expect(c.skip).toBeVisible();
        await expectSizes(page, c.screen, 0);
        await noSerious(page);
        await c.choice(label).click();
        await expect(c.question).toHaveText('Is there anything to study as well?');
        await c.skip.click();
        await openInPlan(page); // (P-118, rewritten: Skip the rest is the review, then Open in Plan.)
        await savePlan(page);
        const b = await storedBody(page, typed === 'the guitar' ? 'Learn the guitar' : 'Learn drawing hands');
        expect(b.kept[0]).toEqual(['chords', 'strumming']);
        expect(b.steps.includes(ADJUST), `${label}: the step that adjusts the list`).toBe(adjusts);
        await openGo(page);
      }
      // Find out: the same follow-up after where to look first.
      const c = await compose(page, 'why my mixes sound thin', 'find');
      await c.go.click();
      await c.field.fill('a mixing book\nthe forum');
      await c.go.click();
      await expect(c.said).toHaveText('Added 2 places to look');
      await expect(c.question).toHaveText('Is that all of them, or will you find more as you go?');
      await c.choice('That’s all').click();
      await openInPlan(page); // (P-118, rewritten: the last answer is the review, then Open in Plan.)
      await savePlan(page);
      const b = await storedBody(page, 'Find out why my mixes sound thin');
      expect(b.kept).toEqual([['a mixing book', 'the forum']]);
      expect(b.steps.some((t) => t.startsWith('Mark it with how far to trust it'))).toBe(false);
    });

    test('P-116 Done when 3 and 4: an empty answer leaves its part out — "Learn it" with no topics typed makes no Study part; with no list typed no follow-up is asked', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      const c = await compose(page, 'play piano', 'learn');
      await expect(c.title).toHaveText('Learn to play piano');
      await c.field.fill('play a song for my mum');
      await c.go.click();
      // (A plain verb: the plain question — "parts of play piano" would not read.)
      await expect(c.question).toHaveText('What parts could you practise on their own?');
      await c.field.fill('scales');
      await c.go.click();
      await c.choice('That’s all').click();
      await expect(c.question).toHaveText('Is there anything to study as well?');
      // Nothing typed, Continue: Study is left out, said, and it ends in Plan.
      await c.go.click();
      await openInPlan(page); // (P-118, rewritten: the last answer is the review, then Open in Plan.)
      await expect(plan(page).title).toHaveText('Learn to play piano');
      await expect(plan(page).screen.getByText('Study', { exact: true })).toHaveCount(0);
      await savePlan(page);
      let b = await storedBody(page, 'Learn to play piano');
      expect(b.parts).toEqual(['Practise', 'Use it']);
      expect(b.steps.join('\n')).not.toContain('topic');
      // No parts typed: no Practise, and no follow-up (it is asked only after a list).
      await openGo(page);
      const d = await compose(page, 'Spanish', 'learn');
      await d.go.click();
      await expect(d.question).toHaveText('What parts of Spanish could you practise on their own?');
      await d.go.click();
      await expect(d.said).toHaveText('Left out Practise');
      await expect(d.question).toHaveText('Is there anything to study as well?');
      await d.field.fill('the subjunctive');
      await d.go.click();
      await openInPlan(page); // (P-118, rewritten: the last answer is the review, then Open in Plan.)
      await savePlan(page);
      b = await storedBody(page, 'Learn Spanish');
      expect(b.parts).toEqual(['Study', 'Use it']);
      expect(b.kept).toEqual([['the subjunctive'], []]);
    });

    test('P-116 Done when 1 and 5: Find out and Decide ask their questions; the question and the decision are what was typed, never asked when run', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      let c = await compose(page, 'why my mixes sound thin', 'find');
      await expect(c.title).toHaveText('Find out why my mixes sound thin');
      await expect(c.question).toHaveText('What do you think the answer is?');
      await expect(c.field).toHaveAttribute('placeholder', 'Your best guess');
      await c.field.fill('the low end is cut');
      await c.go.click();
      await expect(c.question).toHaveText('Where would you look first?');
      await expectSizes(page, c.screen, 1);
      await noSerious(page);
      await c.skip.click();
      // (P-118, rewritten: was "So far" under the question — the review shows the routine as it stands.)
      await expect(c.words.first()).toHaveText('the low end is cut');
      await expect(c.words.nth(1)).toHaveText('Find what bears on it');
      await openInPlan(page);
      await savePlan(page);
      // Started: the first step is the guess; the step that read {question} says "it" and asks nothing.
      await plan(page).forward.click();
      const r = runner(page);
      await expect(r.words).toHaveText('the low end is cut');
      await r.next.click();
      await expect(r.words).toHaveText('Find what bears on it');
      await expect(r.field('question')).toHaveCount(0);
      await r.pause.click();
      await page.getByTestId('go-pause-confirm').click();

      c = await compose(page, 'whether to take the contract job', 'decide');
      await expect(c.title).toHaveText('Decide whether to take the contract job');
      await expect(c.question).toHaveText('What are you choosing between?');
      await expect(c.field).toHaveAttribute('placeholder', 'One per line');
      await c.field.fill('take the contract job\nstay where I am');
      await c.go.click();
      await expect(c.said).toHaveText('Added 2 options');
      await expect(c.question).toHaveText('What matters to you in this choice?');
      await c.field.fill('money\ntime with family');
      await expectSizes(page, c.screen, 1);
      await c.go.click();
      await openInPlan(page); // (P-118, rewritten: the last answer is the review, then Open in Plan.)
      await savePlan(page);
      const b = await storedBody(page, 'Decide whether to take the contract job');
      const choose = b.calls.find((i) => b.data.routines[i.ref!]?.words === 'Choose')!;
      expect(choose.with).toEqual(expect.arrayContaining([{ input: 'options', typed: 'take the contract job and stay where I am' }, { input: 'tests', typed: 'money and time with family' }]));
      expect(JSON.stringify(b.r)).not.toContain('{decision}');
    });

    test('P-116: Make it’s follow-up — Pick one now goes straight to Choose', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      const c = await compose(page, 'a kite', 'make');
      await c.go.click();
      await c.go.click();
      await c.field.fill('paper\nplastic');
      await c.go.click();
      await expect(c.question).toHaveText('Try each of these, or pick one now?');
      await expect(c.screen.getByTestId('go-compose-choice')).toHaveText(['Try each', 'Pick one now']);
      await expectSizes(page, c.screen, 0);
      await c.choice('Pick one now').click();
      await openInPlan(page); // (P-118, rewritten: the last answer is the review, then Open in Plan.)
      await savePlan(page);
      const b = await storedBody(page, 'Make a kite');
      expect(b.kept).toEqual([]);
      expect(b.calls.find((i) => b.data.routines[i.ref!]?.words === 'Choose')!.with).toContainEqual({ input: 'options', typed: 'paper and plastic' });
    });
  });
}
