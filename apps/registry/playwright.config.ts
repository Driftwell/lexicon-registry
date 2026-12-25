import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';
import { browserPaths } from '../../scripts/lib/browser.mjs';

// The browser and its libraries are those of scripts/install-browser.mjs.
const { browsers, libraryPath } = browserPaths(resolve(import.meta.dirname, '../..'));
process.env.PLAYWRIGHT_BROWSERS_PATH = browsers;
process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1';

export default defineConfig({
  testDir: 'e2e',
  outputDir: '.build/test-results',
  reporter: 'list',
  forbidOnly: true,
  workers: 1,
  use: {
    ...devices['Desktop Chrome'],
    launchOptions: {
      env: { ...(process.env as Record<string, string>), LD_LIBRARY_PATH: libraryPath },
    },
  },
});
