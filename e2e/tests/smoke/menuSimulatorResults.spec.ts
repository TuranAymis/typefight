import { test, expect } from '../support/regression';
import { TEXT } from '../support/duelMocks';
import { GamePage } from '../../pages/GamePage';

// End-to-end paths through the menu, the simulator and the results screen: navigation, the blocking error states,
// and a full run with its counters. Other specs cover single controls; these walk the whole loop.

test('every menu entry opens its screen and returns to the menu with focus on the content', async ({
  page,
}) => {
  const game = new GamePage(page);
  await game.open();

  await game.openSimulator();
  await game.backToMenuFromSimulator();

  await game.openResults();
  await game.backToMenuFromResults();
});

test('a wrong key blocks the cursor, names the expected key, and a correct key clears the error', async ({
  page,
}) => {
  const game = new GamePage(page);
  await game.open();
  await game.openSimulator();

  // A wrong first key blocks at index 0 and still counts as a keypress.
  await game.type('x');
  await game.expectText('stat-position', '0 / 43');
  await game.expectText('stat-keypresses', '1');
  await game.expectBlocked("Blocked: Press 't'");

  // "t" after the error at index 0 is not a first attempt; "h" and "e" are.
  await game.type('the');
  await game.expectText('typed-part', 'the');
  await game.expectText('stat-first-attempt', '2');

  // After "the" the expected key is a space: the message must say Space, not a raw blank.
  await game.type('x');
  await game.expectBlocked("Blocked: Press 'Space'");
  await game.expectText('stat-position', '3 / 43');

  await game.press('Space');
  await game.expectNoError();
  await game.expectText('stat-position', '4 / 43');
  // The space came after an error, so it is not a first-attempt hit.
  await game.expectText('stat-first-attempt', '2');
  await game.expectText('stat-keypresses', '6');
});

test('a full run completes, counts every hit, and the results screen returns the simulator to a fresh start', async ({
  page,
}) => {
  const game = new GamePage(page);
  await game.open();
  await game.openSimulator();
  await game.type(TEXT);

  await game.expectCompleted();
  await game.expectText('stat-position', '43 / 43');
  await game.expectText('stat-keypresses', '43');
  await game.expectText('stat-first-attempt', '43');
  await game.expectNoError();

  // Further keys after completion change nothing.
  await game.type('zz');
  await game.expectText('stat-keypresses', '43');

  await game.finishRun();
  await expect(page.getByRole('heading', { name: 'Combat Results' })).toBeVisible();

  await game.tryAgainFromResults();
  await expect(page.locator('#complete-banner')).toHaveCount(0);
  await game.expectText('stat-position', '0 / 43');
  await game.expectText('stat-keypresses', '0');
  await expect(page.getByRole('textbox', { name: 'Yazma alanı' })).toBeFocused();
});

test('the results screen reports the finished run: a wrong first key is corrected and lowers accuracy', async ({
  page,
}) => {
  const game = new GamePage(page);
  await game.open();
  await game.openSimulator();
  await game.type('x');
  await game.type(TEXT);
  await game.expectCompleted();

  await game.finishRun();
  // 44 presses (one wrong, then 43 right). The first 42 targets were hit first time; the wrong key was corrected.
  await game.expectText('result-accuracy', '95.45%');
  await game.expectText('result-errors', '1 corrected · 0 open');
  await expect(page.locator('#result-score')).not.toHaveText('0');
  await expect(page.locator('#result-wpm')).not.toHaveText('0');
});

test('finishing a simulator run without typing says no run exists yet', async ({ page }) => {
  const game = new GamePage(page);
  await game.open();
  await game.openSimulator();
  await game.finishRun();
  await expect(page.locator('#result-accuracy')).toHaveCount(0);
  await expect(page.locator('#run-results')).toContainText('No run yet');
});
