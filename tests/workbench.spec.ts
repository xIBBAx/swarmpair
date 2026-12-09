import { expect, test } from '@playwright/test';

test('a comparison link restores a selected helper outside the shortlist', async ({
  browser,
  context,
  page,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.locator('.card-select').last().click();
  const helper = await page.locator('.estimate-model p').last().innerText();
  await page.getByRole('slider', { name: /Token split/ }).press('End');
  const price = await page.locator('.estimate-totals strong').innerText();
  await page.getByRole('button', { name: 'Share pair' }).click();
  const studio = page.getByRole('dialog', { name: 'Share your comparison' });
  await expect(studio.getByRole('img')).toHaveAccessibleName(
    new RegExp(helper),
  );
  await studio.getByRole('button', { name: 'Copy local link' }).click();
  const link = await page.evaluate(() => navigator.clipboard.readText());

  const recipient = await browser.newContext();
  try {
    const restored = await recipient.newPage();
    await restored.goto(link);
    await expect(restored.locator('.estimate-model p').last()).toHaveText(
      helper,
    );
    await expect(restored.locator('.estimate-totals strong')).toHaveText(price);
    await expect(
      restored.getByRole('slider', { name: /Token split/ }),
    ).toHaveValue('50');
  } finally {
    await recipient.close();
  }
  await studio.getByRole('button', { name: /Shortlist/ }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Share pair' }).click();
  await expect(
    studio.getByRole('button', { name: 'Selected pair' }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('the 3D model loads on request and rotates from its center', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('model-viewer')).toHaveCount(0);
  await page.getByRole('button', { name: 'View in 3D' }).press('Enter');
  await expect(page.getByRole('button', { name: 'Close 3D' })).toBeVisible({
    timeout: 25000,
  });
  const viewer = page.locator('model-viewer');
  type OrbitViewer = HTMLElement & { getCameraOrbit: () => { theta: number } };
  const angle = () =>
    viewer.evaluate((element: OrbitViewer) => element.getCameraOrbit().theta);
  const start = await angle();
  await page.keyboard.press('ArrowRight');
  await expect
    .poll(async () => Math.abs((await angle()) - start))
    .toBeGreaterThan(0.01);
  const center = await viewer.boundingBox();
  if (!center) throw new Error('The 3D model has no visible area');
  const x = center.x + center.width / 2;
  const y = center.y + center.height / 2;
  const beforeDrag = await angle();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + center.width * 0.2, y, { steps: 15 });
  await page.mouse.up();
  await expect
    .poll(async () => Math.abs((await angle()) - beforeDrag))
    .toBeGreaterThan(0.2);
});
