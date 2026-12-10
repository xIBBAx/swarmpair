import { expect, test as base, type Locator, type Page } from '@playwright/test';

export { expect };
export const test = base.extend<{ audit: () => Promise<void> }>({
  audit: [
    async ({ page }, use) => {
      const errors: string[] = [];
      const issues: string[] = [];
      const devtools = await page.context().newCDPSession(page);
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (msg) => {
        if (['warning', 'error'].includes(msg.type())) errors.push(msg.text());
      });
      devtools.on('Log.entryAdded', ({ entry }) => {
        if (['warning', 'error'].includes(entry.level)) errors.push(entry.text);
      });
      devtools.on('Audits.issueAdded', ({ issue }) => issues.push(issue.code));
      await devtools.send('Log.enable');
      await devtools.send('Audits.enable');
      const audit = async () => {
        await checkWidth(page);
        const unnamed = await page
          .locator('input,select,textarea,button')
          .evaluateAll((nodes) =>
            nodes
              .filter((el) => !el.id || !el.getAttribute('name'))
              .map((el) => el.outerHTML.slice(0, 100)),
          );
        expect(unnamed, 'form controls without an id or name').toEqual([]);
        const ids = await page.locator('[id]').evaluateAll((nodes) => nodes.map((el) => el.id));
        expect(new Set(ids).size, 'unique element IDs').toBe(ids.length);
        expect((await devtools.send('Audits.checkFormsIssues')).formIssues).toEqual([]);
        expect(issues, 'Chrome DevTools issues').toEqual([]);
        expect(errors, 'Chrome warnings and errors').toEqual([]);
      };
      await use(audit);
      await audit();
      await devtools.detach();
    },
    { auto: true },
  ],
});

export async function checkWidth(page: Page, surface?: Locator) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    page.viewportSize()!.width,
  );
  if (surface)
    expect(await surface.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
}

export async function dragSplit(page: Page, target: 0 | 100) {
  const disclosure = page.locator('.cost-comparison');
  if ((await disclosure.getAttribute('open')) === null) await disclosure.locator('summary').click();
  const slider = page.locator('#token-split');
  await slider.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const box = (await slider.boundingBox())!;
  const start = box.x + 8 + ((box.width - 16) * Number(await slider.inputValue())) / 100;
  const end = target === 100 ? box.x + box.width - 1 : box.x + 1;
  const y = box.y + box.height / 2;
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
    const session = await page.context().newCDPSession(page);
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: start, y }],
    });
    for (let i = 1; i <= 8; i++) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: start + ((end - start) * i) / 8, y }],
      });
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await session.detach();
  } else {
    await page.mouse.move(start, y);
    await page.mouse.down();
    await page.mouse.move(end, y, { steps: 10 });
    await page.mouse.up();
  }
  await expect(slider).toHaveValue(String(target));
}

export async function expensiveCustom(page: Page, name = 'Studio review model') {
  await page.getByRole('button', { name: 'Custom helper', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('#custom-name').fill(name);
  await dialog.locator('#custom-read').fill('10');
  await dialog.locator('#custom-write').fill('50');
  await dialog.locator('#custom-role').fill('Review a draft against its brief.');
  await dialog.locator('#custom-cached').fill('1');
  await checkWidth(page, dialog);
  await dialog.getByRole('button', { name: 'Compare helper' }).click();
  await expect(dialog).toHaveCount(0);
}
