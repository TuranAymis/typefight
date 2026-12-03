import { expect, type Page } from '@playwright/test';

/**
 * Page object for the menu, the simulator and the results screen. Specs say what the player does; the
 * element ids and button names live here, so a copy or layout change is one edit.
 */
export class GamePage {
  constructor(private readonly page: Page) {}

  async open() {
    await this.page.goto('/');
    await expect(this.page.getByRole('heading', { name: 'TypeFight.io' })).toBeVisible();
  }

  async openSimulator() {
    await this.page.locator('#nav-to-simulator').click();
    await expect(this.page.locator('#screen-simulator')).toBeVisible();
  }

  async backToMenuFromSimulator() {
    await this.page.locator('#nav-sim-to-menu').click();
    await this.expectMenuWithFocus();
  }

  async openResults() {
    await this.page.locator('#nav-to-results').click();
    await expect(this.page.locator('#screen-results')).toBeVisible();
  }

  async backToMenuFromResults() {
    await this.page.locator('#nav-results-to-menu').click();
    await this.expectMenuWithFocus();
  }

  /** Ends the run and waits for the results screen. */
  async finishRun() {
    await this.page.getByRole('button', { name: 'Finish & View Results' }).click();
    await expect(this.page.locator('#screen-results')).toBeVisible();
  }

  async tryAgainFromResults() {
    await this.page.getByRole('button', { name: 'Try Simulator' }).click();
    await expect(this.page.locator('#screen-simulator')).toBeVisible();
  }

  async type(text: string) {
    await this.page.keyboard.type(text);
  }

  async press(key: string) {
    await this.page.keyboard.press(key);
  }

  async expectText(id: string, text: string) {
    await expect(this.page.locator(`#${id}`)).toHaveText(text);
  }

  async expectBlocked(message: string) {
    await expect(this.page.locator('#error-indicator')).toContainText(message);
  }

  async expectNoError() {
    await expect(this.page.locator('#error-indicator')).toHaveCount(0);
  }

  async expectCompleted() {
    await expect(this.page.locator('#complete-banner')).toBeVisible();
  }

  async expectMenuWithFocus() {
    await expect(this.page.locator('#screen-menu')).toBeVisible();
    await expect(this.page.locator('#main-content')).toBeFocused();
  }
}
