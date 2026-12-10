import { readFile } from 'node:fs/promises';
import { expect, test, checkWidth, dragSplit, expensiveCustom } from './browser';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('the work split uses both true solo endpoints and restores them by link', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read']);
  const panel = page.locator('#estimate');
  const paired = panel.getByTestId('paired-price');
  await expect(paired).toHaveText('$1.05');
  for (const [endpoint, cost, state, role] of [
    [100, 4.92, 'STANDBY', 'helper'],
    [0, 0.0852, 'BYPASSED', 'main'],
  ] as const) {
    await dragSplit(page, endpoint);
    expect(Number(await paired.getAttribute('data-usd'))).toBeCloseTo(cost, 10);
    if (endpoint === 100) {
      expect(await paired.getAttribute('data-usd')).toBe(
        await panel.locator('.bar-solo').getAttribute('data-usd'),
      );
      await expect(panel.locator('.cost-delta')).toHaveText('Same cost · 0% difference');
      expect(
        await panel
          .locator('.comparison-bars b')
          .evaluateAll((bars) => bars.map((b) => b.clientWidth / b.parentElement!.clientWidth)),
      ).toEqual([1, 1]);
    }
    await expect(panel.locator('[data-role=' + role + ']')).toHaveAttribute('data-state', state);
    await expect(panel.locator('.meter-signal')).toHaveCount(0);
    await expect(page.locator('.unit-' + role)).toHaveAttribute('data-active', 'false');
    await panel.getByRole('button', { name: 'Copy link' }).click();
    const url = await page.evaluate(() => navigator.clipboard.readText());
    expect(new URL(url).searchParams.get('main')).toBe(String(endpoint));
    await page.goto(url);
    await expect(page.locator('#token-split')).toHaveValue(String(endpoint));
    expect(Number(await paired.getAttribute('data-usd'))).toBeCloseTo(cost, 10);
  }
  await panel.getByRole('button', { name: '20% default' }).click();
  await expect(paired).toHaveText('$1.05');
  await panel.locator('.unit-label').dblclick();
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe('');
  await panel.getByRole('button', { name: 'Balanced', exact: true }).dblclick();
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe('');
});

test('all thirty presets open inline with the correct pair and shareable setup', async ({ page }) => {
  test.setTimeout(45000);
  const mainOptions = page.locator('#main-options button');
  await expect(mainOptions).toHaveCount(5);
  const seen = new Set<string>();
  for (const main of await mainOptions.all()) {
    await main.click();
    const rows = page.locator('.helper-row');
    await expect(rows).toHaveCount(6);
    for (const row of await rows.all()) {
      await row.locator('.choose-helper').click();
      await row.getByRole('button', { name: 'Details & setup' }).click();
      await expect(row).toHaveAttribute('data-selected', 'true');
      const code = JSON.parse(await row.locator('pre').innerText());
      seen.add(code.agents.planner.model + ' / ' + code.agents.worker.model);
      expect(code.model).toBe(code.agents.planner.model);
      expect(code.default_agent).toBe('planner');
      expect(code.agents.planner.permissions).toContainEqual({
        action: 'subagent',
        resource: 'worker',
        effect: 'ask',
      });
      const copy = row.getByRole('button', { name: 'Copy', exact: true });
      const box = (await copy.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
      await checkWidth(page, row.locator('.setup-panel'));
      await row.getByRole('button', { name: '.claude/agents/worker.md' }).click();
      await expect(row.locator('pre')).toContainText('Human review:');
    }
  }
  expect(seen.size).toBe(30);
});

test('filters, saved pairs, sorting and opt-in clearing work without empty panels', async ({ page }) => {
  const deep = page.locator('.helper-row').filter({
    has: page.getByRole('button', { name: 'Compare DeepSeek V4.1 Flash 1017', exact: true }),
  });
  await deep.locator('.choose-helper').click();
  await deep.locator('.save-helper').click();
  await page.locator('.refine-helpers summary').click();
  await page.locator('#helper-order').selectOption('saved');
  await expect(page.locator('.helper-row').first()).toContainText('DeepSeek');
  await page.reload();
  await expect(deep.locator('.save-helper')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.refine-helpers summary').click();
  await page.locator('#work-lens').selectOption('Bulk Cleanup');
  await expect(deep).toHaveAttribute('data-fit', 'true');
  await page.locator('#harness-filter').selectOption('Codex CLI');
  await expect(page.locator('.helper-row')).toHaveCount(0);
  await expect(page.locator('#header-export')).toBeDisabled();
  await expect(page.locator('.scenarios button').first()).toBeDisabled();
  await expect(page.locator('.starter')).toHaveCount(0);
  await page.getByRole('button', { name: 'Show all tools' }).click();
  await expect(page.locator('.helper-row')).toHaveCount(6);
  const clear = page.getByRole('button', { name: 'Clear local choices' });
  page.once('dialog', (d) => d.dismiss());
  await clear.click();
  await expect(deep.locator('.save-helper')).toHaveAttribute('aria-pressed', 'true');
  page.once('dialog', (d) => d.accept());
  await clear.click();
  await expect(clear).toHaveCount(0);
  await deep.locator('.choose-helper').click();
  await expect(deep.locator('.save-helper')).toHaveAttribute('aria-pressed', 'false');
});

test('the workload calculator explains valid and invalid amounts and shows applicable prices', async ({
  page,
}) => {
  const tray = page.locator('#workload-tray'),
    panel = page.locator('#estimate');
  await panel.getByRole('button', { name: /Workload & word/ }).click();
  await expect(tray).toBeVisible();
  await expect(tray.locator('#work-tier')).toHaveCount(0);
  await tray.locator('#work-words').fill('1,250');
  await expect(tray.getByRole('status')).toContainText('1,667 tokens');
  await tray.locator('#work-words').fill('1,25');
  await expect(tray.locator('#work-words')).toHaveAttribute('aria-invalid', 'true');
  await expect(tray.getByRole('status')).toContainText('positive whole word count');
  await page.getByRole('button', { name: 'Compare DeepSeek V4.1 Flash 1017', exact: true }).click();
  await expect(tray.locator('#work-tier')).toBeVisible();
  await tray.locator('#work-mix').selectOption('heavy-read');
  await tray.locator('#work-cache').selectOption('25');
  const peak = Number(await panel.getByTestId('paired-price').getAttribute('data-usd'));
  await tray.locator('#work-tier').selectOption('off-peak');
  expect(Number(await panel.getByTestId('paired-price').getAttribute('data-usd'))).toBeLessThan(peak);
  const box = (await panel.boundingBox())!;
  if (page.viewportSize()!.width > 700) expect(box.height).toBeLessThanOrEqual(620);
  await checkWidth(page, tray);
});

test('each native sheet fits, closes by keyboard or backdrop and returns focus', async ({
  page,
  audit,
}) => {
  for (const opener of [
    page.locator('#header-rates'),
    page.locator('#header-export'),
    page.getByRole('button', { name: 'Custom helper', exact: true }),
  ]) {
    await opener.click();
    const sheet = page.getByRole('dialog');
    await expect(sheet).toHaveCount(1);
    await checkWidth(page, sheet);
    await audit();
    if (await sheet.locator('#rate-search').count()) {
      const search = sheet.locator('#rate-search');
      await search.click();
      await expect(search).toHaveCSS('outline-style', 'none');
      await search.fill('MiMo');
      await expect(sheet.locator('tbody tr')).toHaveCount(1);
      await search.fill('absent model');
      await expect(sheet).toContainText('No matching models');
    }
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await expect(opener).toBeFocused();
    await opener.click();
    await page.mouse.click(1, 1);
    await expect(sheet).toHaveCount(0);
    await expect(opener).toBeFocused();
  }
});

test('custom helpers preserve unknown metrics, saved prices and private text sharing', async ({
  page,
  context,
  audit,
}) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read']);
  const name = 'Auditor ' + 'X'.repeat(86);
  await expensiveCustom(page, name);
  await audit();
  const panel = page.locator('#estimate');
  await expect(panel).toHaveAttribute('data-direction', 'costlier');
  await expect(panel.locator('.cost-delta')).toHaveCSS('color', 'rgb(242, 155, 145)');
  await expect(panel.locator('.bar-pair b')).toHaveCSS('background-color', 'rgb(242, 155, 145)');
  await expect(panel.getByTestId('paired-price')).toHaveText('$11.06');
  await expect(panel.locator('.bot-meter')).toContainText('CUSTOM HELPER');
  await panel.getByRole('button', { name: 'Copy estimate' }).click();
  const copy = await page.evaluate(() => navigator.clipboard.readText());
  expect(copy).toContain(name);
  expect(copy).toContain('125% more');
  expect(copy).not.toContain('?pair=');
  await page.reload();
  await page.getByRole('button', { name: 'Compare ' + name, exact: true }).click();
  await expect(panel.getByTestId('paired-price')).toHaveText('$11.06');
  await page.getByRole('button', { name: 'Custom helper', exact: true }).click();
  for (const [id, value] of Object.entries({
    'custom-name': 'Uncached model',
    'custom-read': '10',
    'custom-write': '50',
    'custom-role': 'Review notes.',
  }))
    await page.locator('#' + id).fill(value);
  await page.getByRole('button', { name: 'Compare helper', exact: true }).click();
  expect(Number(await panel.getByTestId('paired-price').getAttribute('data-usd'))).toBeCloseTo(
    15.384,
    9,
  );
});

for (const cost of ['saving', 'costlier', 'neutral'] as const) {
  test(
    cost + ' exports in both formats and themes with native art and signed prices',
    async ({ page, context, audit }, info) => {
      await context.grantPermissions(['clipboard-write', 'clipboard-read']);
      if (cost === 'costlier') await expensiveCustom(page);
      if (cost === 'neutral') await dragSplit(page, 100);
      await page.locator('#header-export').click();
      const sheet = page.getByRole('dialog');
      for (const mode of ['pair', 'poll'] as const) {
        await sheet
          .getByRole('button', {
            name: mode === 'pair' ? 'Share my pair' : 'Community poll',
            exact: true,
          })
          .click();
        for (const theme of ['light', 'dark'] as const) {
          const dark = theme === 'dark';
          await sheet
            .getByRole('button', { name: dark ? 'Forest ink dark' : 'Buttermilk light', exact: true })
            .click();
          const image = sheet.getByRole('img');
          await expect(image).toBeVisible();
          await audit();
          const [download] = await Promise.all([
            page.waitForEvent('download'),
            sheet.getByRole('link', { name: 'Download PNG' }).click(),
          ]);
          const dest = info.outputPath(cost + '-' + download.suggestedFilename());
          await download.saveAs(dest);
          const bytes = await readFile(dest);
          expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([2400, 1350]);
          const pixels = await image.evaluate(async (el: HTMLImageElement) => {
            await el.decode();
            const canvas = document.createElement('canvas');
            canvas.width = el.naturalWidth;
            canvas.height = el.naturalHeight;
            const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
            ctx.drawImage(el, 0, 0);
            const pixel = (x: number, y: number) =>
              [...ctx.getImageData(Math.round(x * 2), Math.round(y * 2), 1, 1).data]
                .slice(0, 3)
                .join(',');
            ctx.font = '500 17px Inter';
            const arrowX = 205 + ctx.measureText('Plan').width + 13;
            return {
              background: pixel(1, 1),
              aroundMark: pixel(54, 26),
              logo: pixel(65, 35),
              delta: pixel(677, 410),
              arrow: pixel(arrowX + 10, 474),
              outside: pixel(arrowX + 10, 470),
            };
          });
          expect(pixels.background).toBe(dark ? '20,41,30' : '251,249,242');
          expect(pixels.aroundMark).toBe(pixels.background);
          expect(pixels.logo).toBe(dark ? '245,246,236' : '28,36,30');
          expect(pixels.delta).toBe(
            {
              saving: dark ? '154,215,168' : '21,102,73',
              costlier: dark ? '242,155,145' : '168,56,46',
              neutral: dark ? '195,210,193' : '78,88,79',
            }[cost],
          );
          expect(pixels.arrow).toBe(dark ? '195,210,193' : '78,88,79');
          expect(pixels.outside).toBe(pixels.background);
        }
      }
      await sheet.getByRole('button', { name: 'Copy caption' }).click();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
        cost === 'saving'
          ? '$1.05 paired / $4.92'
          : cost === 'costlier'
            ? '$11.06 paired / $4.92'
            : '$4.92 paired / $4.92',
      );
    },
  );
}
