import {
  expect,
  test as base,
  type Locator,
  type Page,
} from '@playwright/test';

export const test = base.extend<{ browserLog: void }>({
  browserLog: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      const devtools = await page.context().newCDPSession(page);
      devtools.on('Log.entryAdded', ({ entry }) => {
        if (entry.level === 'error') errors.push(entry.text);
      });
      await devtools.send('Log.enable');
      await use();
      await devtools.detach();
      expect(errors, 'Chrome console and uncaught page errors').toEqual([]);
    },
    { auto: true },
  ],
});

export async function checkWidth(page: Page, surface?: Locator) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    page.viewportSize()!.width,
  );
  if (surface)
    expect(
      await surface.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1);
}
