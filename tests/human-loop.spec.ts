import { expect, test, checkWidth } from './browser';

test('each handoff responds to the chosen plan without moving the page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const stage = page.locator('.live-stage'),
    gate = page.locator('#hero-checkpoint');
  const start = await page.evaluate(() => window.scrollY);
  for (const [id, choice, result] of [
    ['page', 'Lead with the story', 'One broken lamp'],
    ['notes', 'Lead with decisions', 'Send a one-page guide'],
    ['files', 'Normalize field names', 'item_name'],
  ]) {
    await page.locator('#try-' + id).click();
    await expect(stage).toHaveAttribute('data-phase', 'planning');
    await expect(stage).toHaveAttribute('data-phase', 'awaiting-human');
    await expect(gate).toHaveAccessibleName('Approve handoff');
    await stage.getByRole('button', { name: choice, exact: true }).click();
    await gate.click();
    await expect(stage).toHaveAttribute('data-phase', 'executing');
    await expect(stage).toHaveAttribute('data-phase', 'complete');
    await expect(stage.getByRole('status')).toContainText(result);
    await expect(stage.locator('.story-receipt')).toContainText('Haiku 5.5');
    await expect(stage.locator('.story-receipt')).toContainText('Example complete');
    expect(await page.evaluate(() => window.scrollY)).toBe(start);
  }
  await expect(stage.locator('.story-heading')).not.toContainText('Reviewed by you');
  await gate.click();
  await expect(stage.locator('.story-heading')).toContainText('Reviewed by you');
  const portraits = await stage
    .locator('img')
    .evaluateAll((es) => es.map((e) => ({ source: e.naturalWidth, shown: e.clientWidth })));
  expect(portraits.every((e) => e.source >= 2 * e.shown)).toBe(true);
});

test('hands-on asks at the edit, light touch and watching need no decisions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const stage = page.locator('.live-stage'),
    gate = page.locator('#hero-checkpoint');
  await gate.click();
  await stage.getByRole('button', { name: 'Hands-on', exact: true }).click();
  await page.locator('#try-notes').click();
  await expect(gate).toHaveAccessibleName('Approve handoff');
  await gate.click();
  await expect(gate).toHaveAccessibleName('Approve the edit');
  await expect(stage.getByRole('status')).toContainText('clearer instructions');
  await gate.click();
  await expect(stage).toHaveAttribute('data-phase', 'complete');
  await page.locator('#try-files').click();
  await expect(gate).toHaveAccessibleName('Approve handoff');
  await stage.getByRole('button', { name: 'Watch through' }).click();
  await expect(stage).toHaveAttribute('data-phase', 'complete');
  await expect(gate).toHaveAccessibleName('Mark the example reviewed');
  await page.locator('#estimate').getByRole('button', { name: 'Light touch', exact: true }).click();
  await expect(gate).toHaveAccessibleName('Mark the example reviewed');
  await page.locator('#try-page').click();
  await expect(stage).toHaveAttribute('data-phase', 'complete');
  await expect(stage.getByRole('status')).not.toContainText('reviewed');
  await page.reload();
  await expect(
    page.locator('#estimate').getByRole('button', { name: 'Light touch', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('reduced motion gives an instant result and an optional manual review', async ({ page }) => {
  await page.goto('/');
  const stage = page.locator('.live-stage');
  await page.locator('#try-files').click();
  await expect(stage).toHaveAttribute('data-phase', 'complete', { timeout: 600 });
  await expect(page.locator('.meter-signal')).toHaveCSS('animation-name', 'none');
  await stage.getByRole('button', { name: 'Review steps' }).click();
  await expect(stage).toHaveAttribute('data-phase', 'awaiting-human');
  await page.locator('#hero-checkpoint').click();
  await expect(stage).toHaveAttribute('data-phase', 'complete');
});

test('configuration permissions change with the review preference', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read']);
  await page.goto('/');
  const row = page.locator('.helper-row').first();
  await row.getByRole('button', { name: 'Why devs pair this & setup' }).click();
  for (const [name, effect, edit] of [
    ['Hands-on', 'ask', true],
    ['Light touch', 'allow', false],
    ['Balanced', 'allow', false],
  ] as const) {
    await page.locator('#estimate').getByRole('button', { name, exact: true }).click();
    const config = JSON.parse(await row.locator('pre').innerText());
    expect(config.agents.planner.permissions.at(-1).effect).toBe(effect);
    expect(
      config.agents.worker.permissions.some(
        (r: { action: string; effect: string }) => r.action === 'edit' && r.effect === 'ask',
      ),
    ).toBe(edit);
    await row.getByRole('button', { name: 'Copy', exact: true }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      await row.locator('pre').innerText(),
    );
  }
});

test('the directory groups six tools and the copyable brief follows the selected pair', async ({
  page,
  context,
  audit,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.getByRole('link', { name: 'Run your pair' }).click();
  await page.locator('.walk-tools summary').click();
  const track = page.locator('.tool-track');
  await expect(track).toHaveCount(2);
  expect(await track.first().locator('h4').allTextContents()).toEqual([
    'Goose ',
    'Cherry Studio ',
    'AnythingLLM ',
  ]);
  expect(await track.last().locator('h4').allTextContents()).toEqual([
    'OpenCode ',
    'Cline ',
    'Aider ',
  ]);
  const external = page.locator('.tool-track a');
  await expect(external).toHaveCount(12);
  expect(
    await external.evaluateAll((links) =>
      links.every(
        (a) =>
          a instanceof HTMLAnchorElement &&
          a.target === '_blank' &&
          a.relList.contains('noopener') &&
          a.relList.contains('noreferrer'),
      ),
    ),
  ).toBe(true);
  await page.locator('.starter summary').click();
  await page.locator('#starter-goal').fill('Summarize the committee notes.');
  await page.getByRole('button', { name: 'Copy prompt' }).click();
  const read = () => page.evaluate(() => navigator.clipboard.readText());
  expect(await read()).toContain('Summarize the committee notes.');
  expect(await read()).toContain('parallel copies of Claude Haiku 5.5');
  await page.getByRole('button', { name: 'Choose Claude Sonnet 5.5', exact: true }).click();
  await page.locator('#estimate').getByRole('button', { name: 'Hands-on', exact: true }).click();
  await page.getByRole('button', { name: 'Copy prompt' }).click();
  const prompt = await read();
  expect(prompt).toContain('Claude Sonnet');
  expect(prompt).toContain('each substantial edit');
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('denied')) },
    }),
  );
  await page.getByRole('button', { name: 'Copy prompt' }).click();
  await expect(page.locator('#starter-copy')).toHaveValue(prompt);
  await audit();
});

test('old local helpers migrate and shared views override the stored review preference', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem(
      'swarmpair_local_pairings_v4',
      JSON.stringify([
        {
          id: 'legacy-example',
          orchestratorId: 'claude-opus-5.5',
          subAgentId: 'legacy',
          primaryRole: 'Review drafts.',
          harnesses: ['OpenCode'],
          underratedSkills: [{ label: 'Edit closely' }],
          customSubAgent: {
            name: 'Legacy assistant',
            rates: { inputPerM: 2, cachedInputPerM: 0.5, outputPerM: 6 },
          },
        },
      ]),
    );
    localStorage.setItem('swarmpair_review_preference_v1', 'hands-on');
  });
  await page.reload();
  const legacy = page.getByRole('button', { name: 'Choose Legacy assistant', exact: true });
  await expect(legacy).toBeVisible();
  await legacy.click();
  await expect(page.locator('.bot-meter')).toContainText('CUSTOM HELPER');
  await page
    .locator('.helper-row[data-selected=true]')
    .getByRole('button', { name: 'Why devs pair this & setup' })
    .click();
  await expect(page.locator('.setup-panel')).toContainText('Edit closely');
  const id = await page
    .locator('.helper-row')
    .first()
    .locator('.detail-toggle')
    .getAttribute('aria-controls');
  await page.goto(
    '/?pair=' +
      encodeURIComponent(id!.slice('details-'.length)) +
      '&main=100&oversight=light-touch',
  );
  await expect(page.locator('#token-split')).toHaveValue('100');
  await expect(
    page.locator('#estimate').getByRole('button', { name: 'Light touch', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => localStorage.getItem('swarmpair_review_preference_v1'))).toBe(
    'hands-on',
  );
});

test('the estimate shortcut is visible only while it helps navigate on a phone', async ({
  page,
}) => {
  await page.goto('/');
  const jump = page.locator('.mobile-estimate-link');
  await expect(jump).toBeHidden();
  await page
    .locator('#helpers')
    .evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - innerHeight * 0.45));
  if (page.viewportSize()!.width < 700) {
    await expect(jump).toBeVisible();
    await jump.click();
    await expect(page.locator('#estimate')).toBeInViewport();
    await expect(jump).toBeHidden();
  } else {
    await expect(jump).toBeHidden();
    await expect(page.locator('#estimate')).toBeInViewport();
  }
  await checkWidth(page);
});
