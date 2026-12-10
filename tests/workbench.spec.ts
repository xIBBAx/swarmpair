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
  await page.getByRole('button', { name: 'Light touch', exact: true }).click();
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
      restored.getByRole('button', { name: 'Light touch', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(
      restored.getByRole('slider', { name: /Token split/ }),
    ).toHaveValue('50');
  } finally {
    await recipient.close();
  }
  await studio.getByRole('button', { name: 'Ask Community Poll' }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Share pair' }).click();
  await expect(
    studio.getByRole('button', { name: 'Share My Pair' }),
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
  const beforeStep = await angle();
  await page.getByRole('button', { name: 'Rotate right 15 degrees' }).click();
  await expect
    .poll(async () => (await angle()) - beforeStep)
    .toBeCloseTo(Math.PI / 12, 1);
});

test('pointer focus stays plain and keyboard focus identifies the rate search', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Rate sheet', exact: true }).click();
  const field = page.getByRole('textbox', { name: 'Find a model or provider' });
  await field.click();
  await expect(field).toHaveCSS('box-shadow', 'none');
  await expect(field).toHaveCSS('outline-style', 'none');
  await expect(page.locator('.rate-search')).toHaveCSS(
    'border-bottom-width',
    '1px',
  );
  await field.press('Shift+Tab');
  await expect(
    page.getByRole('button', { name: 'Close rate sheet' }),
  ).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(field).toBeFocused();
  await expect(page.locator('.rate-search')).toHaveCSS(
    'border-bottom-width',
    '2px',
  );
  await field.fill('MiMo');
  await page.getByRole('button', { name: 'Clear search', exact: true }).click();
  await expect(field).toHaveValue('');
  await expect(field).toBeFocused();
});

test('studio framing and reversible entry keep the page in place', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const studio = page.locator('.unit-stage');
  const workbench = page.locator('#workbench');
  const top = () =>
    workbench.evaluate((el) =>
      Math.round(el.getBoundingClientRect().top + scrollY),
    );
  const before = await top();
  await page.getByRole('button', { name: 'View in 3D' }).click();
  await expect(studio).toHaveAttribute('data-phase', 'active', {
    timeout: 25000,
  });
  const helper = studio.getByRole('button', { name: 'Helper', exact: true });
  await helper.click();
  await expect(helper).toHaveAttribute('aria-pressed', 'true');
  await expect(studio.locator('.orbit-hint')).toHaveText(
    'Carries out a smaller task',
  );
  await page.getByRole('button', { name: 'Close 3D' }).click();
  await expect(studio).toHaveAttribute('data-phase', 'closing');
  await page.getByRole('button', { name: 'View in 3D' }).click();
  await expect(studio).toHaveAttribute('data-phase', 'active');
  await expect(
    studio.getByRole('button', { name: 'Pair', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(studio.locator('model-viewer')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(studio).toHaveAttribute('data-phase', 'poster');
  await expect(studio.locator('model-viewer')).toHaveCount(0);
  expect(await top()).toBe(before);
});
