/**
 * Routine executions (task 7.4 and the UI paths of Req 3 to 7): a routine with two open runs. Home has a row for each, told
 * apart by label; a run's ··· Label sheet sets, changes and clears its label; the runner says which run it is (label, else
 * when it was started); My routines says "2 runs going", offers one Resume for each run and Start new; Remove is refused
 * with the number of open runs, and nothing changes. (The domain rules are in executions.fuzz.test.ts; these are the
 * screens, which need a browser.)
 */
import { expect, test } from './fixtures';
import { arrived, home, menuItems, openRoutines, openGo, pauseRun, RoutineSpec, runner, RunSpec, seedGo } from './goFixture';

const ROUTINES: RoutineSpec[] = [{ id: 'pie', name: 'apple pie', steps: ['Peel the apples', 'Roll the dough', 'Bake it'] }];
const RUNS: RunSpec[] = [
  { id: 'pie-a', routine: 'pie', at: 1, status: 'paused', label: 'Batch for Sam', touchedMinutesAgo: 2 },
  { id: 'pie-b', routine: 'pie', at: 0, status: undefined, touchedMinutesAgo: 9 },
];

test.describe('Routine executions: two open runs of one routine', () => {
  test.beforeEach(async ({ page }) => {
    await seedGo(page, ROUTINES, RUNS);
    await openGo(page, 'home');
  });

  test('home has a row for each run, with its label and its accessible name', async ({ page }) => {
    const h = home(page);
    await expect(h.tiles).toHaveCount(2);
    const labelled = h.tiles.filter({ hasText: 'Batch for Sam' });
    await expect(labelled).toHaveCount(1);
    await expect(labelled).toHaveAttribute('aria-label', /apple pie, Batch for Sam/);
    const plain = h.tiles.filter({ hasNotText: 'Batch for Sam' });
    await expect(plain).toHaveCount(1);
    await expect(plain.getByTestId('go-tile-started')).toContainText('Started');
    await expect(plain).not.toHaveAttribute('aria-label', /Batch for Sam/);
  });

  test('the Label sheet sets, changes and clears a run’s label; Close leaves it', async ({ page }) => {
    const h = home(page);
    const plain = () => h.tiles.filter({ hasNotText: 'Batch for Sam' });
    await plain().getByTestId('go-tile-more').click();
    await (await arrived(page, 'go-tile-menu')).getByTestId('go-tile-label').click();
    const sheet = page.getByTestId('go-label-sheet');
    await expect(sheet).toBeVisible();
    await sheet.getByTestId('go-label-words').fill('Tuesday');
    await sheet.getByTestId('go-label-close').click();
    await expect(sheet).toBeHidden();
    await expect(h.tiles.filter({ hasText: 'Tuesday' })).toHaveCount(0);

    await plain().getByTestId('go-tile-more').click();
    await (await arrived(page, 'go-tile-menu')).getByTestId('go-tile-label').click();
    await page.getByTestId('go-label-words').fill('  Tuesday   batch ');
    await page.getByTestId('go-label-keep').click();
    const tuesday = h.tiles.filter({ hasText: 'Tuesday batch' });
    await expect(tuesday).toHaveCount(1);
    await expect(tuesday).toHaveAttribute('aria-label', /apple pie, Tuesday batch/);

    // Changing it, then emptying it: the label goes.
    await tuesday.getByTestId('go-tile-more').click();
    const menu = await arrived(page, 'go-tile-menu');
    await expect(menu.getByTestId('go-tile-label')).toHaveText('Change label');
    await menu.getByTestId('go-tile-label').click();
    await page.getByTestId('go-label-words').fill('');
    await page.getByTestId('go-label-keep').click();
    await expect(h.tiles.filter({ hasText: 'Tuesday batch' })).toHaveCount(0);
    await expect(h.tiles).toHaveCount(2);
  });

  test('the runner says which run it is: its label, else when it was started', async ({ page }) => {
    const h = home(page);
    await h.tiles.filter({ hasText: 'Batch for Sam' }).getByTestId('go-tile-resume').click();
    await expect(runner(page).words).toHaveText('Roll the dough');
    await expect(page.getByTestId('go-runner-which')).toHaveText('apple pie · Batch for Sam');
    // One thing at a time: the labelled run is paused before the other is resumed.
    await pauseRun(page);
    await expect(h.tiles).toHaveCount(2);
    await h.tiles.filter({ hasNotText: 'Batch for Sam' }).getByTestId('go-tile-resume').click();
    await expect(runner(page).words).toHaveText('Peel the apples');
    await expect(page.getByTestId('go-runner-which')).toHaveText(/^apple pie · started /);
  });

  test('My routines: the row says "2 runs going", its menu has one Resume for each run and Start new, and Remove is refused with the count', async ({ page }) => {
    const r = await openRoutines(page);
    await expect(r.row('apple pie')).toContainText('2 runs going: Batch for Sam');
    await r.more('apple pie').click();
    const menu = await arrived(page, 'go-routine-menu');
    const items = menuItems(menu);
    await expect(items.filter({ hasText: /^Resume · / })).toHaveCount(2);
    await expect(items.filter({ hasText: 'Resume · Batch for Sam' })).toHaveCount(1);
    await expect(items.filter({ hasText: /^Resume · started / })).toHaveCount(1);
    await expect(menu.getByRole('menuitem', { name: 'Start new apple pie', exact: true })).toBeVisible();

    await menu.getByRole('menuitem', { name: 'Remove apple pie', exact: true }).click();
    const dialog = page.getByRole('alertdialog');
    await dialog.getByRole('button', { name: 'Remove', exact: true }).click();
    await expect(dialog).toContainText('2 runs of it are still open.');
    await expect(dialog).not.toContainText('End them');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(r.row('apple pie')).toBeVisible();
    await expect(r.row('apple pie')).toContainText('2 runs going');
  });
});
