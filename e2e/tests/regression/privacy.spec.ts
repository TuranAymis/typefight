import { expect, test } from '@playwright/test';

const PAGES = [
  { link: 'Privacy', path: '/privacy.html', heading: 'Privacy policy', lang: 'en' },
  { link: 'Gizlilik', path: '/gizlilik.html', heading: 'Gizlilik politikası', lang: 'tr' },
];

for (const { link, path, heading, lang } of PAGES) {
  test(`the menu opens ${path} in a new tab, and it loads nothing from another site`, async ({
    page,
    context,
    baseURL,
  }, info) => {
    await page.goto('/');
    await expect(page.locator('#screen-menu')).toBeVisible();
    const menuLink = page.getByRole('link', { name: link, exact: true });
    if (info.project.name === 'portal') {
      // Portals link the public page themselves.
      await expect(menuLink).toHaveCount(0);
      return;
    }
    const opened = context.waitForEvent('page');
    await menuLink.click();
    const policy = await opened;
    await expect(policy).toHaveURL(new RegExp(`${path}$`));
    await expect(policy.locator('html')).toHaveAttribute('lang', lang);
    await expect(policy.getByRole('heading', { level: 1 })).toHaveText(heading);

    const outside: string[] = [];
    policy.on('request', (request) => {
      if (!request.url().startsWith(baseURL!)) outside.push(request.url());
    });
    await policy.reload();
    expect(outside).toEqual([]);
  });
}
