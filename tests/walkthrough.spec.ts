import { test, expect, checkWidth } from './browser';

test('the walkthrough follows a real handoff, model choices, price and usable prompt', async ({
  page,
  context,
  audit,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const guide = page.getByRole('complementary', { name: 'Site walkthrough' });
  await expect(guide).toHaveCount(0);
  await page.getByRole('button', { name: 'Take a walkthrough' }).click();
  await expect(guide).toBeVisible();
  await expect(page.locator('#handoff')).toHaveAttribute('data-phase', 'awaiting-human');
  await expect(guide.locator('#walk-hint')).toContainText('approve the plan');
  await page.getByRole('button', { name: 'Lead with the story' }).click();
  await page.getByRole('button', { name: 'Approve handoff', exact: true }).click();
  await expect(page.locator('#handoff [role=status]')).toContainText('One broken lamp');
  await expect(guide.locator('#walk-hint')).toContainText('mark it reviewed');
  await page.getByRole('button', { name: 'Mark the example reviewed' }).click();
  await expect(guide.locator('#walk-hint')).toContainText('You reviewed');
  const next = guide.getByRole('button', { name: 'Next', exact: true });
  await next.click();
  await page.getByRole('button', { name: /GPT-6\.2 Sol/ }).click();
  await expect(guide.locator('#walk-hint')).toContainText('Sol');
  await next.click();
  const helper = page.getByRole('button', { name: 'Compare GLM 5.3 Flash', exact: true });
  await helper.click();
  await expect(guide.locator('#walk-hint')).toContainText('GLM 5.3 Flash');
  await expect(guide.locator('#walk-hint')).toContainText(
    await page.getByTestId('paired-price').innerText(),
  );
  await next.click();
  const slider = page.locator('#token-split');
  await slider.press('End');
  await expect(slider).toHaveValue('100');
  await expect(guide.locator('#walk-hint')).toContainText('both cost');
  await slider.press('ArrowLeft');
  await expect(slider).toHaveValue('99');
  await expect(guide.locator('[aria-current=step]')).toHaveText('Estimate');
  await page.locator('#estimate').getByRole('button', { name: 'Light touch', exact: true }).click();
  await next.click();
  await expect(page.locator('#starter-goal')).toBeVisible();
  await expect(guide.locator('#walk-hint')).toContainText('Light touch');
  await page.locator('#starter-goal').fill('Compare the workshop feedback.');
  await page.getByRole('button', { name: 'Copy prompt' }).click();
  const prompt = await page.evaluate(() => navigator.clipboard.readText());
  expect(prompt).toContain('Compare the workshop feedback.');
  expect(prompt).toContain('GPT-6.2 Sol');
  expect(prompt).toContain('GLM 5.3 Flash');
  expect(prompt).toContain('Bring me the finished work for review.');
  await audit();
  await guide.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(guide).toHaveCount(0);
  await expect(page.locator('.starter summary')).toBeFocused();
  await expect(page.locator('#starter-goal')).toHaveValue('Compare the workshop feedback.');
  await expect(helper).toHaveAttribute('aria-pressed', 'true');
  await expect(slider).toHaveValue('99');
  await page.getByRole('button', { name: 'Take a walkthrough' }).click();
  await expect(guide.locator('[aria-current=step]')).toHaveText('Handoff');
});

test('every chapter is reachable without performing a step or covering the controls', async ({
  page,
  audit,
}) => {
  await page.goto('/#walkthrough');
  const guide = page.getByRole('complementary', { name: 'Site walkthrough' });
  for (const [label, target] of [
    ['Handoff', 'handoff'],
    ['Main AI', 'planner'],
    ['Helper', 'helpers'],
    ['Estimate', 'estimate'],
    ['Run', 'run-tools'],
  ]) {
    const tab = guide.getByRole('button', { name: new RegExp('Step [1-5] of 5, ' + label + '$') });
    if (label === 'Handoff')
      await page
        .locator('.workbench-page')
        .evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: 'instant' }));
    await tab.click();
    await expect(tab).toHaveAttribute('aria-current', 'step');
    await expect(page.locator('#' + target)).toHaveAttribute('data-guided', 'true');
    await expect(page.locator('[data-guided=true]')).toHaveCount(1);
    const bounds = await page.evaluate((id) => {
      const dock = document.querySelector('.walkthrough')!.getBoundingClientRect();
      const work = document.querySelector('.workbench-page')!.getBoundingClientRect();
      const target = document.getElementById(id)!.getBoundingClientRect();
      return {
        boundary: Math.abs(work.bottom - dock.top),
        visible: Math.min(work.bottom, target.bottom) - Math.max(work.top, target.top),
        dockBottom: dock.bottom,
        height: innerHeight,
      };
    }, target);
    expect(bounds.boundary).toBeLessThanOrEqual(1);
    expect(bounds.visible).toBeGreaterThan(35);
    expect(bounds.dockBottom).toBeLessThanOrEqual(bounds.height + 1);
    await checkWidth(page, guide);
    await audit();
  }
  await guide.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(guide.locator('[aria-current=step]')).toHaveText('Estimate');
  await guide.getByRole('button', { name: 'Exit', exact: true }).click();
  await expect(guide).toHaveCount(0);
  await expect(page.locator('#token-split')).toBeFocused();
  await page.reload();
  await expect(guide).toHaveCount(0);
});

test('keyboard navigation respects real controls and Escape closes an open sheet first', async ({
  page,
}) => {
  await page.goto('/#walkthrough');
  const guide = page.getByRole('complementary', { name: 'Site walkthrough' });
  const current = guide.locator('[aria-current=step]');
  await current.focus();
  await page.keyboard.press('ArrowRight');
  await expect(current).toHaveText('Main AI');
  await expect(current).toBeFocused();
  await page.keyboard.press('End');
  await expect(current).toHaveText('Run');
  await page.keyboard.press('Home');
  await expect(current).toHaveText('Handoff');
  await guide.getByRole('button', { name: 'Step 4 of 5, Estimate' }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(current).toHaveText('Helper');
  await expect(current).toBeFocused();
  await guide.getByRole('button', { name: 'Step 3 of 5, Helper' }).click();
  await page.getByRole('button', { name: 'Custom helper', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(guide).toBeVisible();
  await expect(current).toHaveText('Helper');
  await guide.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(guide.locator('h2')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(guide.getByRole('button', { name: 'Try this step' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#token-split')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#token-split')).toHaveValue('21');
  const returnButton = page.getByRole('button', { name: 'Back to walkthrough' });
  const lastEstimateControl = page.locator('#estimate button:visible:not(:disabled)').last();
  await lastEstimateControl.focus();
  await page.keyboard.press('Tab');
  await expect(returnButton).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(guide.locator('h2')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(guide).toHaveCount(0);
  await expect(page.locator('#token-split')).toBeFocused();
});

test('an explicitly opened tour preserves shared settings and drafts, including on skip', async ({
  page,
}) => {
  const query =
    '?pair=claude-opus-5.5__muse-ember-1.1&main=0&cache=25&profile=heavy-read&oversight=hands-on';
  await page.goto('/' + query);
  await page.locator('.starter summary').click();
  await page.locator('#starter-goal').fill('An existing draft.');
  const local = await page.evaluate(() => JSON.stringify(localStorage));
  await page.getByRole('button', { name: 'Take a walkthrough' }).click();
  const guide = page.getByRole('complementary', { name: 'Site walkthrough' });
  await expect(guide.locator('#walk-hint')).toContainText('helper handles');
  await guide.getByRole('button', { name: 'Step 5 of 5, Run' }).click();
  await expect(guide.locator('#walk-hint')).toContainText('full task to Muse Ember');
  await expect(page.locator('#starter-goal')).toHaveValue('An existing draft.');
  await guide.locator('h2').focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('#starter-goal')).toBeFocused();
  await guide.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(page.locator('#token-split')).toHaveValue('0');
  await expect(
    page.locator('#estimate').getByRole('button', { name: 'Hands-on', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  expect(new URL(page.url()).search).toBe(query);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(local);
});

test('an empty helper list has an honest path back to a real estimate', async ({ page, audit }) => {
  await page.goto('/#walkthrough');
  const guide = page.getByRole('complementary', { name: 'Site walkthrough' });
  await guide.getByRole('button', { name: 'Step 3 of 5, Helper' }).click();
  await page.locator('.refine-helpers summary').click();
  await page.locator('#harness-filter').selectOption('Codex CLI');
  await expect(guide.locator('#walk-hint')).toContainText('no matching helpers');
  await guide.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(guide.locator('#walk-hint')).toContainText('Select a helper');
  await guide.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.locator('.starter')).toHaveCount(0);
  await expect(guide.locator('#walk-hint')).toContainText('Explore each tool');
  await guide.getByRole('button', { name: 'Step 3 of 5, Helper' }).click();
  await page.getByRole('button', { name: 'Show all tools' }).click();
  await expect(guide.locator('#walk-hint')).toContainText('Muse Ember');
  await guide.getByRole('button', { name: 'Step 4 of 5, Estimate' }).click();
  await expect(page.locator('#token-split')).toHaveValue('20');
  await audit();
});

test('page navigation follows the guide and repeated visits do not reopen it', async ({ page }) => {
  await page.goto('/#workbench');
  await page.getByRole('button', { name: 'Take a walkthrough' }).click();
  const guide = page.getByRole('complementary', { name: 'Site walkthrough' });
  await page.getByRole('link', { name: 'Build a pair' }).click();
  await expect(guide.locator('[aria-current=step]')).toHaveText('Main AI');
  await page.getByRole('link', { name: 'Run your pair', exact: true }).click();
  await expect(guide.locator('[aria-current=step]')).toHaveText('Run');
  await page.getByRole('link', { name: 'SwarmPair home', exact: true }).click();
  await expect(guide.locator('[aria-current=step]')).toHaveText('Handoff');
  await guide.getByRole('button', { name: 'Exit', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Take a walkthrough' })).toBeFocused();
  await page.goto('/');
  await expect(guide).toHaveCount(0);
});
