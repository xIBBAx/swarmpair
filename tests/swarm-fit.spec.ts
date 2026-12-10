import { test, expect, checkWidth } from './browser';

test('a cold visit shows the real pair, specialty and community signal before any cost', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Pick your main AI. See which sub-agent swarm fits best.' }),
  ).toBeVisible();
  for (const item of [
    '.unit-main .nameplate',
    '.unit-helper .nameplate',
    '.stage-fit strong',
    '.stage-fit .signal-pill',
  ])
    await expect(page.locator(item)).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.unit-helper')).toContainText('×3 parallel');
  await expect(page.locator('.stage-fit')).toContainText('Research & Search');
  await expect(page.locator('.stage-fit')).toContainText('Community Favorite');
  await expect(page.locator('.hero')).not.toContainText('$');
  await expect(page.locator('#main-options')).not.toContainText('$');
  await expect(page.locator('#helper-order')).toHaveValue('fit');
  await expect(page.locator('#token-split')).toBeHidden();
  expect(requests.some((url) => /directory.*\.(js|json)(\?|$)/.test(url))).toBe(false);
});

test('small mains offer fresh-context copies, real specialty filtering and shareable setup', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.getByRole('button', { name: 'Small & Fast Mains' }).click();
  for (const name of ['Claude Haiku 5.5', 'DeepSeek V4.1 Flash 1017', 'Gemini 3.8 Flash']) {
    await page.locator('#main-search').fill(name);
    await page.locator('#main-options button').first().click();
    await expect(page.locator('.strategy-strip')).toContainText('fresh context');
    const selected = page.locator('.helper-row[data-selected=true]');
    await expect(selected.locator('.model-id')).toContainText(name);
    await expect(selected).toContainText('Same-Model Swarm');
    await page.locator('.cost-comparison summary').click();
    await expect(page.locator('.cost-delta')).toContainText('Same cost');
    await page.locator('.cost-comparison summary').click();
    await page.getByRole('button', { name: 'Local / Private', exact: true }).click();
    await expect(selected.locator('.model-id')).toContainText('Qwen4');
    await expect(page.locator('.helper-row')).toHaveCount(1);
    await selected.locator('.detail-toggle').click();
    await expect(selected.locator('.setup-panel')).toContainText('LM Studio');
    const cfg = JSON.parse(await selected.locator('pre').innerText());
    expect(cfg.providers.lmstudio.settings.baseURL).toBe('http://127.0.0.1:1234/v1');
    if (name.startsWith('DeepSeek')) {
      await expect(selected.locator('.setup-panel')).toContainText('Reported with this main model');
      await expect(selected.locator('.receipts a').first()).toHaveAttribute('href', /four_qwen/);
    }
    await page.getByRole('button', { name: 'Copy setup link' }).click();
    const link = await page.evaluate(() => navigator.clipboard.readText());
    expect(new URL(link).searchParams.get('job')).toBe('Local / Private');
    await page.goto(link);
    await expect(
      page.getByRole('button', { name: 'Local / Private', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.unit-helper .nameplate')).toContainText('Qwen4');
    await expect(page.locator('.cost-comparison')).not.toHaveAttribute('open');
    await checkWidth(page);
  }
});

test('cross-tier directory results, unknown prices and legacy pair links round trip', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  for (const [search, result] of [
    ['Neon', 'Gemini 4 Neon'],
    ['Hydrogen', 'Gemini 4 Hydrogen'],
    ['Solar Mini 4.5', 'Solar Mini 4.5'],
  ]) {
    await page.locator('#main-search').fill(search);
    const button = page.locator('#main-options button').filter({ hasText: result }).first();
    await button.click();
    await expect(page.locator('.unit-main .nameplate strong')).toHaveText(result!);
  }
  await page.getByRole('button', { name: 'Copy setup link' }).click();
  await page.goto(await page.evaluate(() => navigator.clipboard.readText()));
  await expect(page.locator('.unit-main')).toContainText('Solar Mini 4.5');
  await page.locator('#main-search').fill('My Personal Model');
  await page.getByRole('button', { name: /Use “My Personal Model” as an unlisted main/ }).click();
  await expect(page.locator('.unit-main')).toContainText('My Personal Model');
  await page.locator('.cost-comparison summary').click();
  await expect(page.locator('.cost-comparison')).toContainText('Estimate unavailable');
  await expect(page.locator('.cost-comparison')).not.toContainText('$0');
  await page.getByRole('button', { name: 'Copy setup link' }).click();
  await page.goto(await page.evaluate(() => navigator.clipboard.readText()));
  await expect(page.locator('.stage-fit')).toContainText('Community Vote Open');
  await page.goto('/?pair=claude-opus-5.5__mimo-v2.6-pro');
  await expect(page.locator('.unit-helper')).toContainText('MiMo');
  await expect(page.locator('.stage-fit')).toContainText('Community Vote Open');
});

test('votes stay on device and publishing a poll requires the visitor to share it', async ({
  page,
  context,
}) => {
  await page.goto('/');
  const entry = page.locator('.helper-row').first();
  await page.evaluate(() =>
    localStorage.setItem(
      'swarmpair_voted_pairs_v4',
      JSON.stringify({ 'claude-opus-5.5__claude-haiku-5.5': true }),
    ),
  );
  await page.reload();
  await expect(entry.locator('.run-vote')).toHaveAttribute('aria-pressed', 'false');
  await entry.locator('.run-vote').click();
  const other = await context.newPage();
  await other.goto('/');
  await expect(other.locator('.run-vote').first()).toHaveAttribute('aria-pressed', 'true');
  await other.locator('.run-vote').first().click();
  await expect(entry.locator('.run-vote')).toHaveAttribute('aria-pressed', 'false');
  await other.close();
  await page.getByRole('button', { name: 'Ask the community', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Ask Community Poll' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('dialog').getByRole('img')).toHaveAttribute(
    'alt',
    /research or bulk edits/,
  );
});

test('reported pairs, specialty briefs and open questions keep their evidence distinct', async ({
  page,
}) => {
  await page.goto('/');
  for (const [mainId, helper, signal] of [
    ['gemini-4-neon', 'Gemini 4 Hydrogen', 'Community Favorite'],
    ['gpt-6.2-astra', 'GPT-6.2 Sol', 'Specialist Pick'],
    ['gpt-6.2-sol', 'GPT-6.1 Terra', 'Community Favorite'],
  ]) {
    await page.locator('[id="planner-' + mainId + '"]').click();
    const row = page.locator('.helper-row[data-selected=true]');
    await expect(row.locator('.model-id')).toContainText(helper!);
    await expect(row.locator('.signal-pill')).toHaveText(signal!);
    await row.locator('.detail-toggle').click();
    expect(await row.locator('.receipts li').count()).toBeGreaterThanOrEqual(
      signal === 'Community Favorite' ? 2 : 1,
    );
  }
  await page.getByRole('button', { name: 'Fast UI & Drafting', exact: true }).click();
  await expect(page.locator('.setup-fit')).toContainText('Check the interface');
  await page.locator('.starter summary').click();
  await expect(page.locator('.starter-body')).toContainText('Check the interface');
  await page.locator('#main-search').fill('Muse Ember 1.1');
  await page.locator('#main-options button').first().click();
  await expect(page.locator('.stage-fit')).toContainText('Community Vote Open');
  await expect(page.locator('.setup-fit')).toContainText('exact model unconfirmed');
});
