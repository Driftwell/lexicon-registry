import { spawn, type ChildProcess } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { startFakeSource } from '../scripts/fake-source.mjs';

const root = resolve(import.meta.dirname, '../../..');
const { namespace } = JSON.parse(readFileSync(resolve(root, 'namespace.json'), 'utf8'));
const statement = `${namespace}.license.statement`;
const network = 'fm.freemix.license.grant';

let source: Awaited<ReturnType<typeof startFakeSource>>;
let server: ChildProcess;
let url: string;

test.beforeAll(async () => {
  source = await startFakeSource();
  const child = spawn(process.execPath, [resolve(root, 'apps/registry/src/server.ts')], {
    env: {
      PATH: process.env.PATH,
      PORT: '0',
      NETWORK_SEARCH: 'on',
      NETWORK_SOURCE_URL: source.url,
      RATE_LIMIT_PER_MINUTE: '100000',
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  server = child;
  url = await new Promise((done, fail) => {
    child.on('exit', () => fail(new Error('the server stopped')));
    child.stdout.on('data', (chunk) => {
      const found = /http:\/\/127\.0\.0\.1:\d+/.exec(String(chunk));
      if (found) done(found[0]);
    });
  });
});

test.afterAll(() => {
  server?.kill();
  source?.close();
});

const PAGES = [
  '/',
  `/lexicons/${statement}`,
  `/lexicons/${namespace}.content.addressProof`,
  `/lexicons/${network}`,
  '/search',
  '/search?q=license',
  '/search?q=zzqxjvwkpt',
  '/before-you-create',
  '/docs/public-records',
  '/docs/images',
  '/docs/address-proof',
  '/docs/conventions',
  '/docs/reuse',
  '/nothing-here',
];

/** Presses Tab until the element has the focus, and checks that the focus shows. */
async function tabTo(page: Page, selector: string) {
  const target = page.locator(selector).first();
  for (let presses = 0; presses < 30; presses += 1) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((element) => element === document.activeElement)) {
      await expect(target).not.toHaveCSS('outline-style', 'none');
      return;
    }
  }
  throw new Error(`Tab does not reach ${selector}`);
}

test('search and open the first result with the keyboard alone', async ({ page }) => {
  await page.goto(url);
  await tabTo(page, '#q');
  await page.keyboard.type('license');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Results' })).toBeVisible();
  await tabTo(page, '.results a');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: statement })).toBeVisible();
});

test('read our type, then compare it with a published one', async ({ page }) => {
  await page.goto(`${url}/search?q=license`);
  await page.getByRole('link', { name: statement, exact: true }).click();
  await expect(page.getByRole('rowheader', { name: 'attribution' })).toBeVisible();
  await expect(page.getByText('in the same account as the subject (')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Valid: spec.json' })).toBeVisible();
  await page.goBack();
  await page.getByRole('link', { name: network, exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: network })).toBeVisible();
  await expect(page.getByRole('rowheader', { name: 'aiTraining', exact: true })).toBeVisible();
});

for (const path of PAGES) {
  test(`${path} fits a narrow screen and passes the accessibility check`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.goto(`${url}${path}`);
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width).toBeLessThanOrEqual(360);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations).toEqual([]);
    }
  });
}
