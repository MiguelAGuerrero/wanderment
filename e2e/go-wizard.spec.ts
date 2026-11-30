/**
 * P-118 (the owner, 2026-11-28: "none of the composer buttons work … I actually thought like a step wizard of sorts";
 * "Yes, build the wizard"; "Plain dots"; the three full pages). Each line of its *Done when* is a test here:
 *
 * 1. New is a full-screen step wizard: a top bar with ✕, "New routine" and plain dots (spoken "Question 2 of 4", never
 *    shown as a number); the first screen asks "What do you want to do?" with the five starts as full-width cards.
 * 2. The cards always respond: a TAP with nothing typed focuses the field from the tap and says so in one line.
 * 3. One question per screen with Back, Continue and Skip the rest; a review screen with "Open in Plan" (into the draft).
 * 4. Browser Back steps back through the questions; an answer changed after Back is written once.
 * 5. "A routine" is a full-screen picker with its close in view; the library preview is a pushed page and a template's
 *    Copy… goes through the wizard; Places is a pushed page.
 *
 * It runs in the desktop project and as an iPhone with touch (playwright.config.ts, "iphone": taps are taps there).
 * Expected values come from the roadmap item, the owner's answers and DESIGN.md — never from running the code.
 */
import { AxeBuilder } from '@axe-core/playwright';
import { Locator, Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { arrived, editPlan, exported, home, openRoutines, plan, routines, RoutineSpec, savePlan, settled, startGo } from './goFixture';

const SHOTS = '.polish/current/P-118/shots';
const PAPER = 'rgb(244, 241, 232)';
const MORNING: RoutineSpec = { id: 'morning', name: 'Morning pages', steps: ['Brew coffee', 'Write three pages'] };
const PLAIN: RoutineSpec = { id: 'design', name: 'Product design', steps: ['Sketch it', 'Show it'] };

async function noSerious(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  expect(serious, serious.join('\n')).toEqual([]);
}

/** DESIGN.md's sizes on what is in front: every control ≥ 48 × 48 inside the window, text ≥ 16 px, nothing cut sideways; the filled buttons. */
async function expectSizes(page: Page, scope: Locator, filled: number) {
  const found = await scope.evaluate(
    (root, paper) => {
      const shown = (e: Element) => {
        const b = e.getBoundingClientRect();
        return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[inert]');
      };
      const controls = [...root.querySelectorAll('button, [role="button"], input, textarea, a[href]')].filter(shown);
      const name = (e: Element) => e.getAttribute('aria-label') || (e as HTMLElement).innerText || '';
      const small = controls.filter((e) => e.getBoundingClientRect().width < 47.5 || e.getBoundingClientRect().height < 47.5).map((e) => `${name(e)} ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`);
      const outside = controls.filter((e) => e.getBoundingClientRect().left < -0.5 || e.getBoundingClientRect().right > innerWidth + 0.5).map(name);
      const texts = [...root.querySelectorAll('*')].filter((e) => shown(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()));
      const tiny = texts.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => e.textContent!.slice(0, 30));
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

/** The wizard's screen in front: its first screen, or a question or the review. */
const front = (page: Page) => page.locator('[data-testid="go-new-sheet"], [data-testid="go-compose"][data-settled="true"]').filter({ visible: true });
const wiz = (page: Page) => {
  const screen = front(page);
  return {
    screen,
    close: screen.getByRole('button', { name: 'Close', exact: true }),
    title: screen.getByTestId('go-wizard-title'),
    dots: screen.getByTestId('go-wizard-dot'),
    on: screen.locator('[data-testid="go-wizard-dot"][data-on="true"]'),
    step: screen.getByTestId('go-wizard-step'),
    // The first screen.
    field: screen.getByTestId('go-new-name'),
    starts: screen.getByTestId('go-new-start'),
    start: (key: string) => screen.locator(`[data-testid="go-new-start"][data-start="${key}"]`),
    scratch: screen.getByTestId('go-new-plan'),
    hint: screen.getByTestId('go-new-hint'),
    // A question, a follow-up, the review.
    name: screen.getByTestId('go-compose-name'),
    question: screen.getByTestId('go-compose-question'),
    answer: screen.getByTestId('go-compose-field'),
    choice: (label: string) => screen.getByTestId('go-compose-choice').filter({ hasText: label }),
    back: screen.getByTestId('go-compose-back'),
    skip: screen.getByTestId('go-compose-skip'),
    go: screen.getByTestId('go-compose-continue'),
    open: screen.getByTestId('go-compose-open'),
    words: screen.getByTestId('go-compose-words'),
  };
};
/** As the person does it: a tap (the iPhone project has touch), else a click. `force`: a card that is aria-disabled still takes it. */
async function press(target: Locator, force = false) {
  if (test.info().project.name === 'iphone') await target.tap({ force });
  else await target.click({ force });
}
async function openNew(page: Page) {
  await home(page).newBtn.click();
  await arrived(page, 'go-new-sheet');
  return wiz(page);
}
/** A screen's dots: how many, which is on, and what a screen reader hears — and that nothing shows a number. */
async function expectDots(page: Page, total: number, current: number, spoken: string) {
  const w = wiz(page);
  await expect(w.dots).toHaveCount(total);
  await expect(w.on).toHaveCount(1);
  expect(await w.dots.evaluateAll((ds) => ds.findIndex((d) => d.getAttribute('data-on') === 'true'))).toBe(current);
  await expect(w.step).toHaveText(spoken);
  // (For a screen reader only: drawn as nothing; the dots carry no number.)
  await expect(w.step).toHaveCSS('opacity', '0');
  await expect(w.screen.getByTestId('go-wizard-dot-row')).toHaveText('');
}
const shot = async (page: Page, name: string) => {
  if (test.info().project.name === 'chromium' && page.viewportSize()?.width === 390) await page.screenshot({ path: `${SHOTS}/${name}.png` });
};

for (const size of [
  { width: 390, height: 844, label: '390 × 844' },
  { width: 195, height: 422, label: '195 × 422 (200 %)' },
]) {
  test.describe(`P-118 New as a step wizard, at ${size.label}`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    test('Done when 1 and 3: the bar (✕, "New routine", plain dots spoken "Question n of m"); "What do you want to do?" and five full-width cards; one question per screen with Back, Continue and Skip the rest; a follow-up’s answers; the review in plain words with "Open in Plan" — Plan in Edit with the draft', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      let w = await openNew(page);
      await expect(page).toHaveURL(/\/go\/new$/);
      // The bar: ✕ top-left, the title, the dots at the right.
      await expect(w.close).toBeVisible();
      const x = (await w.close.boundingBox())!;
      expect(x.x).toBeLessThan(60);
      expect(x.y).toBeLessThan(80);
      await expect(w.title).toHaveText('New routine');
      await expect(w.screen.getByRole('heading', { level: 1 })).toHaveText('New routine');
      await expect(w.screen.getByRole('heading', { level: 2 })).toHaveText('What do you want to do?');
      // Nothing typed: Work it out's four screens (this one, its two questions, the review).
      await expectDots(page, 4, 0, 'Question 1 of 3');
      await expect(w.field).toBeFocused();
      await expect(w.field).toHaveAccessibleName('What do you want to do?');
      await expect(w.field).toHaveAccessibleDescription('Question 1 of 3');
      // The example is clearly one: "e.g. …", and dimmer than typed words.
      await expect(w.field).toHaveAttribute('placeholder', 'e.g. learn to play piano');
      const [example, typedColour] = await w.field.evaluate((e) => [getComputedStyle(e, '::placeholder').color, getComputedStyle(e).color]);
      const light = (c: string) => c.match(/\d+/g)!.slice(0, 3).reduce((a, n) => a + Number(n), 0);
      expect(light(example)).toBeLessThan(light(typedColour) * 0.7);
      // Five full-width cards, each its name and line.
      await expect(w.starts).toHaveCount(5);
      await expect(w.starts).toHaveText(['Work it out figure it out as you go', 'Make it something to build or finish', 'Learn it something to get better at', 'Find out a question to answer', 'Decide a choice to make']);
      const field = (await w.field.boundingBox())!;
      for (const card of await w.starts.all()) expect(Math.abs((await card.boundingBox())!.width - field.width)).toBeLessThan(6);
      await expect(w.scratch).toHaveText('Start from scratch');
      await expectSizes(page, w.screen, 0);
      await noSerious(page);
      await shot(page, '01-new-empty');
      // Typed: the start the words point to is filled; Learn it asks three questions (the follow-up comes with a list).
      await w.field.fill('drawing hands');
      await w.field.fill('learn drawing hands');
      await expect(w.start('learn')).toHaveAttribute('data-marked', 'true');
      await expect(w.start('learn')).toHaveAccessibleName('Learn it, something to get better at, suggested');
      await expectDots(page, 5, 0, 'Question 1 of 4');
      await expectSizes(page, w.screen, 1);
      await shot(page, '02-new-typed');

      await press(w.start('learn'));
      w = wiz(page);
      await expect(w.question).toHaveText('What do you want to be able to do?');
      await expect(page).toHaveURL(/\/go\/compose\/[^?]+\?at=0$/);
      await expect(w.name).toHaveText('Learn drawing hands');
      await expect(w.answer).toBeFocused();
      await expect(w.answer).toHaveAccessibleDescription('Question 2 of 4');
      await expectDots(page, 5, 1, 'Question 2 of 4');
      await expect(w.back).toHaveText('Back');
      await expect(w.skip).toHaveText('Skip the rest');
      await expect(w.go).toHaveText('Continue');
      // Back at the left, Continue lowest and full width, Skip the rest the right side door.
      const [back, skip, go] = [(await w.back.boundingBox())!, (await w.skip.boundingBox())!, (await w.go.boundingBox())!];
      expect(back.x).toBeLessThanOrEqual(skip.x);
      expect(go.y).toBeGreaterThan(back.y);
      await expectSizes(page, w.screen, 1);
      await noSerious(page);
      await shot(page, '03-question');
      await w.answer.fill('draw a hand from memory');
      await press(w.go);

      await expect(w.question).toHaveText('What parts of drawing hands could you practise on their own?');
      await expect(w.answer).toBeFocused();
      await expectDots(page, 5, 2, 'Question 3 of 4');
      // A list typed: its follow-up comes into the count.
      await w.answer.fill('proportions\nfingers');
      await expectDots(page, 6, 2, 'Question 3 of 5');
      await expectSizes(page, w.screen, 1);
      await shot(page, '04-question-list');
      await press(w.go);

      await expect(w.question).toHaveText('Is that all of them, or will you find more as you go?');
      await expectDots(page, 6, 3, 'Question 4 of 5');
      await expect(w.choice('That’s all')).toBeFocused();
      await expect(w.go).toHaveCount(0);
      await expect(w.back).toBeVisible();
      await expect(w.skip).toBeVisible();
      await expectSizes(page, w.screen, 0);
      await noSerious(page);
      await shot(page, '05-follow-up');
      await press(w.choice('I’ll find more'));

      await expect(w.question).toHaveText('Is there anything to study as well?');
      await expectDots(page, 6, 4, 'Question 5 of 5');
      await w.answer.fill('anatomy of the hand');
      await press(w.go);

      // The review: the routine as it stands, in plain words; Open in Plan the one filled button.
      await expect(w.open).toHaveText('Open in Plan');
      await expect(page).toHaveURL(/\?at=review$/);
      await expect(w.name).toHaveText('Learn drawing hands');
      await expect(w.name).toBeFocused();
      await expectDots(page, 6, 5, 'Review');
      await expect(w.words.first()).toHaveText('draw a hand from memory');
      for (const item of ['proportions', 'fingers', 'anatomy of the hand']) await expect(w.words.filter({ hasText: new RegExp(`^${item}$`) })).toHaveCount(1);
      for (const words of await w.words.allTextContents()) expect(words).not.toMatch(/[{}]|\bgives\b/);
      await expect(w.screen.getByText(/[{}]/)).toHaveCount(0);
      await expect(w.skip).toHaveCount(0);
      await expectSizes(page, w.screen, 1);
      await noSerious(page);
      await shot(page, '06-review');
      await w.open.scrollIntoViewIfNeeded();
      await shot(page, '07-review-end');
      await press(w.open);

      // Plan, in Edit, with the draft; "Made “…”" and its Undo; the wizard is gone — Back from Plan is home.
      const p = plan(page);
      await expect(p.title).toHaveText('Learn drawing hands');
      await expect(p.save).toBeVisible();
      await expect(p.notice).toContainText('Made “Learn drawing hands”');
      await page.goBack();
      await expect(settled(page, 'home')).toBeVisible();
      await expect(front(page)).toHaveCount(0);
      // Saved, the answers are the routine's, each once.
      await (await openRoutines(page)).row('Learn drawing hands').click();
      await savePlan(page);
      const data = await exported(page);
      const r = Object.values(data.routines).find((x) => x.words === 'Learn drawing hands')!;
      expect(r.items![0].text).toBe('draw a hand from memory');
      const kept = Object.values(data.routines).flatMap((x) => ((x.each as { kept?: string[] } | undefined)?.kept ? [(x.each as { kept: string[] }).kept] : []));
      expect(kept).toEqual(expect.arrayContaining([['proportions', 'fingers'], ['anatomy of the hand']]));
    });

    test('Done when 2 (the owner’s bug): a TAP on a start — or Start from scratch, or Return — with nothing typed focuses the field from the tap and says one line; nothing is made', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      const w = await openNew(page);
      await expect(w.field).toHaveValue('');
      for (const target of [w.start('work'), w.start('make'), w.start('learn'), w.start('find'), w.start('decide'), w.scratch]) {
        // Said unavailable, but never `disabled`: a tap reaches it.
        await expect(target).toHaveAttribute('aria-disabled', 'true');
        await expect(target).not.toHaveAttribute('disabled', /.*/);
        expect(await target.evaluate((e) => getComputedStyle(e).pointerEvents)).not.toBe('none');
        // Focus is somewhere else first, so the field's focus is the tap's.
        await w.field.blur();
        await expect(w.field).not.toBeFocused();
        await expect(w.hint).toHaveCount(0);
        await press(target, true);
        await expect(w.field).toBeFocused();
        await expect(w.hint).toHaveText('Say what you want to do first');
        await expect(w.hint).toHaveAttribute('role', 'alert');
        await expect(page).toHaveURL(/\/go\/new$/);
        await shot(page, '08-tap-with-nothing-typed');
        // Typing puts the line away.
        await w.field.fill('x');
        await expect(w.hint).toHaveCount(0);
        await w.field.fill('');
      }
      // Return with nothing typed: the same.
      await w.field.press('Enter');
      await expect(w.hint).toHaveText('Say what you want to do first');
      await expect(page).toHaveURL(/\/go\/new$/);
      await expectSizes(page, w.screen, 0);
      await noSerious(page);
      // Nothing was made by any of it.
      await press(w.close);
      await expect(page).toHaveURL(/\/go\/?$/);
      const names = Object.values((await exported(page)).routines).filter((r) => r.named !== false).map((r) => r.words);
      expect(names).toEqual(['Morning pages']);
    });

    test('Done when 4: browser Back steps back through the screens, each keeping what was typed; an answer changed after Back is written once; Back to the first screen takes the routine back', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      let w = await openNew(page);
      await w.field.fill('a kite');
      await press(w.start('make'));
      w = wiz(page);
      await expect(w.question).toHaveText('What is the kite for?');
      await w.answer.fill('for the beach');
      await press(w.go);
      await expect(w.question).toHaveText('How will you know it’s done?');
      await w.answer.fill('it flies');
      await press(w.go);
      await expect(w.question).toHaveText('What are a few ways you could make it?');
      await w.answer.fill('paper\nplastic');
      await press(w.go);
      await expect(w.question).toHaveText('Try each of these, or pick one now?');
      // The browser's Back: one screen back, the words there as typed.
      await page.goBack();
      await expect(w.question).toHaveText('What are a few ways you could make it?');
      await expect(w.answer).toHaveValue('paper\nplastic');
      await page.goBack();
      await expect(w.question).toHaveText('How will you know it’s done?');
      await expect(w.answer).toHaveValue('it flies');
      // Forward again by Continue (unchanged: nothing is written twice), then the ways changed.
      await press(w.go);
      await expect(w.question).toHaveText('What are a few ways you could make it?');
      await expect(w.answer).toHaveValue('paper\nplastic');
      await w.answer.fill('paper\nsilk');
      await press(w.go);
      await press(w.choice('Try each'));
      await expect(w.open).toBeVisible();
      await expect(w.words.filter({ hasText: /^(paper|silk|plastic)$/ })).toHaveText(['paper', 'silk']);
      // Back (the button) from the review: the follow-up, then the ways — and the browser's Back to the first screen.
      await press(w.back);
      await expect(w.question).toHaveText('Try each of these, or pick one now?');
      await expect(w.choice('Try each')).toHaveAttribute('aria-pressed', 'true');
      await page.goBack();
      await page.goBack();
      await page.goBack();
      await expect(w.question).toHaveText('What is the kite for?');
      await expect(w.answer).toHaveValue('for the beach');
      await page.goBack();
      // The first screen: what was typed is there, and nothing is made — the routine its start made is gone again.
      await expect(page).toHaveURL(/\/go\/new$/);
      await expect(wiz(page).field).toHaveValue('a kite');
      await expect(wiz(page).field).toBeFocused();
      // A start again makes it anew (the name is free), and the answers go in once.
      await press(wiz(page).start('make'));
      await expect(w.question).toHaveText('What is the kite for?');
      await w.answer.fill('for the beach');
      await press(w.go);
      await expect(w.question).toHaveText('How will you know it’s done?');
      await press(w.go);
      await expect(w.question).toHaveText('What are a few ways you could make it?');
      await w.answer.fill('paper\nplastic');
      await press(w.go);
      await expect(w.question).toHaveText('Try each of these, or pick one now?');
      await page.goBack();
      await expect(w.answer).toHaveValue('paper\nplastic');
      await w.answer.fill('paper\nsilk');
      await press(w.go);
      await press(w.choice('Try each'));
      await press(w.open);
      await savePlan(page);
      const data = await exported(page);
      expect(Object.values(data.routines).filter((r) => r.words === 'Make a kite')).toHaveLength(1);
      const kept = Object.values(data.routines).flatMap((x) => ((x.each as { kept?: string[] } | undefined)?.kept ? [(x.each as { kept: string[] }).kept] : []));
      expect(kept).toEqual([['paper', 'silk']]);
    });

    test('✕ and Esc on the first screen make nothing and go back where New was opened (home, My routines); ✕ mid-way keeps what is built, with its Undo', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      let w = await openNew(page);
      await w.field.fill('a kite');
      await press(w.close);
      await expect(settled(page, 'home')).toBeVisible();
      w = await openNew(page);
      await page.keyboard.press('Escape');
      await expect(settled(page, 'home')).toBeVisible();
      const r = await openRoutines(page);
      await r.newBtn.click();
      w = wiz(page);
      await expect(w.field).toBeFocused();
      await press(w.close);
      await expect(settled(page, 'routines')).toBeVisible();
      await r.newBtn.click();
      await wiz(page).field.fill('redo my CV');
      await press(wiz(page).start('work'));
      await wiz(page).answer.fill('list my jobs');
      await press(wiz(page).close);
      await expect(routines(page).row('Redo my CV')).toHaveCount(1);
      await expect(routines(page).notice).toContainText('Made “Redo my CV”');
      await expect(page).toHaveURL(/\/go\/routines$/);
      expect(Object.values((await exported(page)).routines).filter((x) => x.named !== false).map((x) => x.words).sort()).toEqual(['Morning pages', 'Redo my CV']);
    });

    test('Done when 5: the library preview is a pushed page (← Back in view, top-left); a template’s Copy… goes through the wizard on its start, the field started with its words', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING]);
      await openRoutines(page);
      await settled(page, 'routines').getByRole('tab', { name: 'Library', exact: true }).click();
      const libRow = (name: string) => settled(page, 'routines').getByTestId('go-lib-row').filter({ has: page.getByTestId('go-lib-name').getByText(name, { exact: true }) });
      await libRow('Recall before you look').click();
      let pg = await arrived(page, 'go-lib-sheet' as never);
      await expect(pg).toHaveAttribute('data-page', 'back');
      const back = pg.getByTestId('go-lib-close');
      await expect(back).toHaveAccessibleName('Back');
      const b = (await back.boundingBox())!;
      expect(b.x).toBeLessThan(60);
      expect(b.y).toBeLessThan(80);
      // The whole page: as tall as the window.
      expect((await pg.boundingBox())!.height).toBeGreaterThan(size.height - 80);
      await expect(pg.getByRole('heading', { level: 1 })).toHaveText('Recall before you look');
      await expect(pg.getByTestId('go-lib-copy')).toBeInViewport();
      await expectSizes(page, pg, 1);
      await noSerious(page);
      await shot(page, '10-library-preview-page');
      // The browser's Back closes it (My routines stays).
      await page.goBack();
      await expect(page.getByTestId('go-lib-sheet')).toHaveCount(0);
      await expect(settled(page, 'routines')).toBeVisible();
      // A template's Copy…: the wizard, on that start (filled once words are typed), the field started with its words.
      await libRow('Learn ▢').click();
      pg = await arrived(page, 'go-lib-sheet' as never);
      await pg.getByTestId('go-lib-copy').click();
      let w = wiz(page);
      await expect(page).toHaveURL(/\/go\/new\?.*start=learn/);
      await expect(w.field).toHaveValue('Learn ');
      await expect(w.field).toBeFocused();
      // Its words alone are not something to do yet.
      await press(w.start('learn'), true);
      await expect(w.hint).toHaveText('Say what you want to do first');
      await w.field.fill('Learn the guitar');
      await expect(w.start('learn')).toHaveAttribute('data-marked', 'true');
      await press(w.start('learn'));
      w = wiz(page);
      await expect(w.name).toHaveText('Learn the guitar');
      await expect(w.question).toHaveText('What do you want to be able to do?');
      await press(w.close);
      await expect(routines(page).notice).toContainText('Made “Learn the guitar”');
      // Make a decision: its start is Decide, whatever the words would point to (they point to none here).
      await libRow('Make a decision').click();
      pg = await arrived(page, 'go-lib-sheet' as never);
      await pg.getByTestId('go-lib-copy').click();
      w = wiz(page);
      await expect(w.field).toHaveValue('');
      await w.field.fill('a new laptop');
      await expect(w.start('decide')).toHaveAttribute('data-marked', 'true');
      await expect(w.start('work')).toHaveAttribute('data-marked', 'false');
      await w.field.press('Enter');
      await expect(wiz(page).question).toHaveText('What are you choosing between?');
    });

    test('Done when 5: "A routine" is a full-screen picker — ✕ in view, Find, Yours | Library; a library row’s page goes back to it; Places is a pushed page whose row ··· opens over a page, not a sheet', async ({ page }) => {
      await startGo(page, [], 'home', [MORNING, PLAIN]);
      const r = await openRoutines(page);
      await r.row('Product design').click();
      const p = plan(page);
      await editPlan(page);
      await p.screen.getByTestId('go-plan-add-routine').click();
      let pick = await arrived(page, 'go-routines-sheet' as never);
      await expect(pick).toHaveAttribute('data-page', 'close');
      const x = pick.getByRole('button', { name: 'Close', exact: true });
      await expect(x).toBeInViewport();
      expect((await x.boundingBox())!.y).toBeLessThan(80);
      expect((await pick.boundingBox())!.height).toBeGreaterThan(size.height - 80);
      await expect(pick.getByRole('heading', { level: 1 })).toHaveText('Add a routine');
      await expect(pick.getByRole('heading', { level: 2 })).toHaveText(['Yours', 'Library']);
      await expectSizes(page, pick, 0);
      await noSerious(page);
      await shot(page, '11-a-routine-picker');
      // Find narrows both.
      await pick.getByTestId('go-routines-sheet-find').fill('recall');
      await expect(pick.getByTestId('go-routines-sheet-row')).toHaveCount(0);
      await expect(pick.getByTestId('go-routines-sheet-lib')).toHaveCount(1);
      await pick.getByTestId('go-routines-sheet-find').fill('morning');
      await expect(pick.getByTestId('go-routines-sheet-row')).toHaveText(['Morning pages']);
      await pick.getByTestId('go-routines-sheet-find').fill('');
      // A library row: its page; Back is the picker again.
      await pick.getByTestId('go-routines-sheet-lib').first().click();
      const lib = await arrived(page, 'go-lib-sheet' as never);
      await expect(lib.getByTestId('go-lib-copy')).toHaveText('Copy and add');
      await lib.getByTestId('go-lib-close').click();
      pick = await arrived(page, 'go-routines-sheet' as never);
      await x.click();
      await expect(page.getByTestId('go-routines-sheet')).toHaveCount(0);

      // Places: a pushed page from the routine's ···.
      await p.more('Product design').click();
      await (await arrived(page, 'go-plan-routine')).getByRole('menuitem', { name: 'Places for Product design', exact: true }).click();
      const places = await arrived(page, 'go-places-sheet');
      await expect(places).toHaveAttribute('data-page', 'back');
      await expect(places.getByTestId('go-places-close')).toHaveAccessibleName('Back');
      expect((await places.getByTestId('go-places-close').boundingBox())!.y).toBeLessThan(80);
      expect((await places.boundingBox())!.height).toBeGreaterThan(size.height - 80);
      await expect(places.getByRole('heading', { level: 1 })).toHaveText('Places for Product design');
      await places.getByTestId('go-places-add').click();
      await places.getByTestId('go-place-name').fill('Sketchbook');
      await places.getByTestId('go-place-where').fill('left shelf');
      await places.getByTestId('go-place-keep').click();
      await expectSizes(page, places, 0);
      await noSerious(page);
      await shot(page, '12-places-page');
      await places.getByRole('button', { name: 'More for Sketchbook', exact: true }).click();
      await arrived(page, 'go-place-menu');
      // The menu is over a page (beneath it, the page can't be reached) — there is no sheet.
      await expect(places).toHaveAttribute('inert', '');
      await expect(page.locator('[role="dialog"]').filter({ has: page.getByRole('button', { name: 'Close', exact: true }) })).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('go-place-menu')).toHaveCount(0);
      // The browser's Back closes the page; Plan is as it was, in Edit.
      await page.goBack();
      await expect(page.getByTestId('go-places-sheet')).toHaveCount(0);
      await expect(p.save).toBeVisible();
    });
  });
}
