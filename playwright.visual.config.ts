import { defineConfig, devices } from '@playwright/test';

/**
 * Takes a screenshot of every screen at phone, tablet and desktop widths for a manual look (see
 * e2e/visual). Separate from the test suite: npx playwright test -c playwright.visual.config.ts
 */
export default defineConfig({
  testDir: './e2e/visual',
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:5190' },
  // Its own strict port: never photograph another project's server.
  webServer: {
    command: 'npm run dev -w @typefight/web -- --port 5190 --strictPort',
    url: 'http://localhost:5190',
    reuseExistingServer: false,
  },
});
