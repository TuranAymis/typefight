import { test, expect } from './support/regression';
import { TEXT } from './support/duelMocks';

// End-to-end paths through the menu, the simulator and the results screen: navigation, the blocking error states,
// and a full run with its counters. Other specs cover single controls; these walk the whole loop.

test('every menu entry opens its screen and returns to the menu with focus on the content', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'TypeFight.io' })).toBeVisible();

  await page.locator('#nav-to-simulator').click();
  await expect(page.locator('#screen-simulator')).toBeVisible();
  await page.locator('#nav-sim-to-menu').click();
  await expect(page.locator('#screen-menu')).toBeVisible();
  await expect(page.locator('#main-content')).toBeFocused();

  await page.locator('#nav-to-results').click();
  await expect(page.locator('#screen-results')).toBeVisible();
  await page.locator('#nav-results-to-menu').click();
  await expect(page.locator('#screen-menu')).toBeVisible();
  await expect(page.locator('#main-content')).toBeFocused();
});

test('a wrong key blocks the cursor, names the expected key, and a correct key clears the error', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('#nav-to-simulator').click();

  // A wrong first key blocks at index 0 and still counts as a keypress.
  await page.keyboard.type('x');
  await expect(page.locator('#stat-position')).toHaveText('0 / 43');
  await expect(page.locator('#stat-keypresses')).toHaveText('1');
  await expect(page.locator('#error-indicator')).toContainText("Blocked: Press 't'");

  // "t" after the error at index 0 is not a first attempt; "h" and "e" are.
  await page.keyboard.type('the');
  await expect(page.locator('#typed-part')).toHaveText('the');
  await expect(page.locator('#stat-first-attempt')).toHaveText('2');

  // After "the" the expected key is a space: the message must say Space, not a raw blank.
  await page.keyboard.type('x');
  await expect(page.locator('#error-indicator')).toContainText("Blocked: Press 'Space'");
  await expect(page.locator('#stat-position')).toHaveText('3 / 43');

  await page.keyboard.press('Space');
  await expect(page.locator('#error-indicator')).toHaveCount(0);
  await expect(page.locator('#stat-position')).toHaveText('4 / 43');
  // The space came after an error, so it is not a first-attempt hit.
  await expect(page.locator('#stat-first-attempt')).toHaveText('2');
  await expect(page.locator('#stat-keypresses')).toHaveText('6');
});

test('a full run completes, counts every hit, and the results screen returns the simulator to a fresh start', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('#nav-to-simulator').click();
  await page.keyboard.type(TEXT);

  await expect(page.locator('#complete-banner')).toBeVisible();
  await expect(page.locator('#stat-position')).toHaveText('43 / 43');
  await expect(page.locator('#stat-keypresses')).toHaveText('43');
  await expect(page.locator('#stat-first-attempt')).toHaveText('43');
  await expect(page.locator('#error-indicator')).toHaveCount(0);

  // Further keys after completion change nothing.
  await page.keyboard.type('zz');
  await expect(page.locator('#stat-keypresses')).toHaveText('43');

  await page.getByRole('button', { name: 'Finish & View Results' }).click();
  await expect(page.locator('#screen-results')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Combat Results' })).toBeVisible();

  await page.getByRole('button', { name: 'Try Simulator' }).click();
  await expect(page.locator('#screen-simulator')).toBeVisible();
  await expect(page.locator('#complete-banner')).toHaveCount(0);
  await expect(page.locator('#stat-position')).toHaveText('0 / 43');
  await expect(page.locator('#stat-keypresses')).toHaveText('0');
  await expect(page.getByRole('textbox', { name: 'Yazma alanı' })).toBeFocused();
});

test('the results screen reports the finished run: a wrong first key is corrected and lowers accuracy', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('#nav-to-simulator').click();
  await page.keyboard.type('x');
  await page.keyboard.type(TEXT);
  await expect(page.locator('#complete-banner')).toBeVisible();

  await page.getByRole('button', { name: 'Finish & View Results' }).click();
  await expect(page.locator('#screen-results')).toBeVisible();
  // 44 presses (one wrong, then 43 right). The first 42 targets were hit first time; the wrong key was corrected.
  await expect(page.locator('#result-accuracy')).toHaveText('95.45%');
  await expect(page.locator('#result-errors')).toHaveText('1 corrected · 0 open');
  await expect(page.locator('#result-score')).not.toHaveText('0');
  await expect(page.locator('#result-wpm')).not.toHaveText('0');
});

test('finishing a simulator run without typing says no run exists yet', async ({ page }) => {
  await page.goto('/');
  await page.locator('#nav-to-simulator').click();
  await page.getByRole('button', { name: 'Finish & View Results' }).click();
  await expect(page.locator('#screen-results')).toBeVisible();
  await expect(page.locator('#result-accuracy')).toHaveCount(0);
  await expect(page.locator('#run-results')).toContainText('No run yet');
});
