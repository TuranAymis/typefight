import { expect, test, type Page } from '@playwright/test';
import { mockPlayer, startBody } from '../tests/support/duelMocks';
import { registerNickname } from '../tests/support/navigation';

// PNGs go to test-results/visual/<width>-<screen>.png. The API is mocked; only the web fonts are loaded.
const VIEWPORTS = [
  { width: 360, height: 740 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
];

const LONG_TEXT =
  'the quick brown fox jumps over the lazy dog while seven wizards mix a jug of liquid and the ' +
  'night watch counts every lamp along the quiet harbour road';

const profile = {
  playerId: 'p1',
  nickname: 'Ada',
  rating: 1016,
  sessions: 5,
  bestWpm: 88,
  averageAccuracy: 96.5,
  duels: { played: 4, won: 3, lost: 1, drawn: 0 },
  badges: [{ id: 'first-duel', earnedAt: 1 }],
  cursorEffect: 'default',
};

const row = (rank: number, nickname: string, wpm: number) => ({
  rank,
  playerId: `p${rank}`,
  nickname,
  wpm,
  accuracy: 97,
});

const mockApi = async (page: Page) => {
  await page.route('**/api/**', (route) => route.fulfill({ status: 404, json: {} }));
  await page.route('**/api/events', (route) => route.fulfill({ status: 204 }));
  await mockPlayer(page);
  await page.route('**/api/profile/p1', (route) => route.fulfill({ json: profile }));
  await page.route('**/api/leaderboard**', (route) =>
    route.fulfill({
      json: {
        entries: [row(1, 'Ada', 120), row(2, 'LongestNickname1', 100), row(3, 'Cy', 90)],
        me: row(57, 'Me', 40),
      },
    }),
  );
  await page.route('**/api/duel/start', (route) =>
    route.fulfill({ status: 201, json: { ...startBody(false), text: LONG_TEXT } }),
  );
};

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width}px`, () => {
    test.use({ viewport });

    const shoot = async (page: Page, name: string) => {
      await page.mouse.move(0, 0);
      await page.screenshot({
        path: `test-results/visual/${viewport.width}-${name}.png`,
        fullPage: true,
        animations: 'disabled',
      });
      const widths = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ]);
      expect.soft(widths[0], `${name}: no horizontal scroll`).toBe(widths[1]);
    };

    test.beforeEach(async ({ page }) => {
      await mockApi(page);
      await page.goto('/');
      await expect(page.locator('#screen-menu')).toBeVisible();
      // Without the real fonts the pictures would show the system fallback.
      const loaded = await page.evaluate(async () => {
        const fonts = ['400 16px Inter', '700 16px "Chakra Petch"', '400 16px "JetBrains Mono"'];
        const faces = await Promise.all(fonts.map((font) => document.fonts.load(font)));
        return faces.every((list) => list.length > 0);
      });
      expect(loaded, 'web fonts are loaded').toBe(true);
    });

    test('menu, nickname, profile and leaderboard', async ({ page }) => {
      await shoot(page, 'menu');
      await page.locator('#nav-to-nickname').click();
      await shoot(page, 'nickname');
      await page.locator('#nickname-cancel').click();
      await registerNickname(page);
      await expect(page.locator('#player-line')).toContainText('Ada');
      await shoot(page, 'menu-player');
      await page.locator('#nav-to-profile').click();
      await expect(page.locator('#profile-stats')).toBeVisible();
      await shoot(page, 'profile');
      await page.locator('#profile-back').click();
      await page.locator('#nav-to-leaderboard').click();
      await expect(page.locator('#board-table')).toBeVisible();
      await shoot(page, 'leaderboard');
    });

    test('simulator and results', async ({ page }) => {
      await page.locator('#nav-to-results').click();
      await shoot(page, 'results-empty');
      await page.locator('#nav-results-to-menu').click();
      await page.locator('#nav-to-simulator').click();
      await page.keyboard.type('the');
      await shoot(page, 'simulator');
      await page.keyboard.press('z');
      await expect(page.locator('#error-indicator')).toBeVisible();
      // The error cursor is steady; only the normal cursor blinks.
      await expect(page.locator('#screen-simulator [class*="charCursorError"]')).toHaveCSS(
        'animation-name',
        'none',
      );
      await shoot(page, 'simulator-error');
      await page.locator('#nav-sim-to-results').click();
      await expect(page.locator('#run-results')).toBeVisible();
      await shoot(page, 'results');
    });

    test('onboarding and duel', async ({ page }) => {
      await registerNickname(page);
      await page.locator('#nav-to-duel').click();
      await expect(page.locator('#screen-onboarding')).toBeVisible();
      await shoot(page, 'onboarding');
      await page.locator('#onboarding-skip').click();
      await expect(page.locator('#duel-find')).toBeVisible();
      await shoot(page, 'duel-lobby');
      await page.locator('#duel-find').click();
      await expect(page.locator('#duel-hud')).toBeVisible({ timeout: 15_000 });
      await page.locator('[role=textbox]').focus();
      await page.keyboard.type('the quick ', { delay: 40 });
      // The letter to type next must be dark on the white cursor, not the muted text colour.
      await expect(page.locator('#duel-stream [data-cursor]')).toHaveCSS(
        'color',
        'rgb(10, 13, 18)',
      );
      await shoot(page, 'duel-fight');
    });
  });
}
