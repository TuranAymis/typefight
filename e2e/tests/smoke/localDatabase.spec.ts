import { expect, test, type Response } from '@playwright/test';
import { openDuel } from '../support/navigation';

interface DuelStart {
  text: string;
  opponent: { nickname: string };
}

interface DuelSubmit {
  verified: boolean;
  duel: { winner: string; rating: { after: number } };
}

// The only spec without API mocks: browser -> web proxy -> API -> PostgreSQL.
test('a new player duels and the result is stored in the database', async ({ page }) => {
  test.setTimeout(90_000);
  const nickname = `e2e_${Date.now().toString(36)}`;

  await page.goto('/');
  await page.locator('#nav-to-nickname').click();
  await page.locator('#nickname-input').fill(nickname);
  await page.locator('#nickname-save').click();
  await openDuel(page);

  const starting = page.waitForResponse('**/api/duel/start');
  await page.locator('#duel-find').click();
  const start = (await (await starting).json()) as DuelStart;
  await expect(page.locator('#duel-opponent-name')).toHaveText(start.opponent.nickname);
  await expect(page.locator('#duel-hud')).toBeVisible({ timeout: 8000 });

  // Type at an uneven human pace until the text or the fight is over.
  let submitted: Response | undefined;
  const submitting = page.waitForResponse('**/api/duel/submit', { timeout: 80_000 });
  void submitting.then(
    (response) => (submitted = response),
    () => undefined,
  );
  await page.locator('[role=textbox]').focus();
  for (const [index, key] of [...start.text].entries()) {
    if (submitted || !(await page.locator('#duel-hud').isVisible())) break;
    await page.keyboard.press(key === ' ' ? 'Space' : key);
    await page.waitForTimeout(70 + ((index * 37) % 61));
  }
  const response = await submitting;
  expect(response.status(), await response.text()).toBe(200);
  const { verified, duel } = (await response.json()) as DuelSubmit;
  expect(verified).toBe(true);
  await expect(page.locator('#duel-result-title')).toHaveAttribute('data-winner', duel.winner);

  // Both screens read the stored rows back after a reload.
  await page.goto('/');
  await page.locator('#nav-to-profile').click();
  await expect(page.locator('#stat-rating')).toHaveText(String(duel.rating.after));
  await expect(page.locator('#stat-duels')).toHaveText('1');
  await expect(page.locator('[data-badge=first-duel]')).toHaveAttribute('data-earned', 'true');

  await page.goto('/');
  await page.locator('#nav-to-leaderboard').click();
  await expect(page.locator('#board-table, #board-my-rank').getByText(nickname)).toBeVisible();
});
