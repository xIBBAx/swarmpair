import { test, expect, checkWidth } from './browser';

test('the walkthrough follows a real handoff, model choices, price and usable prompt', async ({
  page,
  context,
  audit,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const guide = page.getByRole('region', { name: 'Site walkthrough' });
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
  const next = guide.locator('.walk-actions .button.primary');
  await next.click();
  await page.getByRole('button', { name: /GPT-6\.2 Sol/ }).click();
  await expect(guide.locator('#walk-hint')).toContainText('Sol');
  await next.click();
  const helper = page.getByRole('button', { name: 'Choose GPT-6.1 Terra', exact: true });
  await helper.click();
  await expect(guide.locator('#walk-hint')).toContainText('GPT-6.1 Terra');
  await expect(guide.locator('#walk-hint')).toContainText('Research & Search');
  await next.click();
  const slider = page.locator('#token-split');
  await expect(slider).toBeHidden();
  await page.locator('.cost-comparison summary').click();
  await expect(slider).toBeVisible();
  await slider.press('End');
  await expect(slider).toHaveValue('100');
  await expect(guide.locator('.cost-delta')).toContainText('Same cost');
  await slider.press('ArrowLeft');
  await expect(slider).toHaveValue('99');
  await expect(guide.locator('[aria-current=step]')).toHaveText('Setup');
  await page.locator('#estimate').getByRole('button', { name: 'Light touch', exact: true }).click();
  await next.click();
  await expect(page.locator('#starter-goal')).toBeVisible();
  await expect(guide.locator('#walk-hint')).toContainText('Light touch');
  await page.getByRole('button', { name: 'Use the example task' }).click();
  await expect(page.locator('#starter-goal')).toHaveValue(/repair day.*Lead with the story/);
  await page.locator('#starter-goal').fill('Compare the workshop feedback.');
  await page.getByRole('button', { name: 'Copy prompt' }).click();
  const prompt = await page.evaluate(() => navigator.clipboard.readText());
  expect(prompt).toContain('Compare the workshop feedback.');
  expect(prompt).toContain('GPT-6.2 Sol');
  expect(prompt).toContain('GPT-6.1 Terra');
  expect(prompt).toContain('Bring me the finished work for review.');
  await audit();
  await guide.getByRole('button', { name: 'Finish walkthrough', exact: true }).click();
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
  const guide = page.getByRole('region', { name: 'Site walkthrough' });
  const forward = guide.locator('.walk-actions .primary');
  await expect(forward).toBeVisible();
  const anchor = await forward.boundingBox();
  for (const [label, target] of [
    ['Handoff', 'handoff'],
    ['Main AI', 'planner'],
    ['Specialty', 'helpers'],
    ['Setup', 'estimate'],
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
      const dock = document.querySelector('.walk-actions')!.getBoundingClientRect();
      const work = document.querySelector('.workbench-page')!.getBoundingClientRect();
      const target = document.getElementById(id)!.getBoundingClientRect();
      return {
        overlap:
          Math.max(0, Math.min(work.right, dock.right) - Math.max(work.left, dock.left)) *
          Math.max(0, Math.min(work.bottom, dock.bottom) - Math.max(work.top, dock.top)),
        visible: Math.min(work.bottom, target.bottom) - Math.max(work.top, target.top),
        dockBottom: dock.bottom,
        height: innerHeight,
      };
    }, target);
    expect(bounds.overlap).toBeLessThanOrEqual(1);
    await expect(
      page.locator(
        ['#handoff', '#planner', '#helpers', '#estimate', '#run-tools']
          .map((id) => id + ':visible')
          .join(','),
      ),
    ).toHaveCount(1);
    expect(bounds.visible).toBeGreaterThan(35);
    expect(bounds.dockBottom).toBeLessThanOrEqual(bounds.height + 1);
    expect(await forward.boundingBox()).toEqual(anchor);
    await checkWidth(page, guide);
    await audit();
  }
  await guide.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(guide.locator('[aria-current=step]')).toHaveText('Setup');
  await guide.getByRole('button', { name: 'Exit walkthrough', exact: true }).click();
  await expect(guide).toHaveCount(0);
  await expect(page.locator('.checkpoints button[aria-pressed=true]')).toBeFocused();
  await page.reload();
  await expect(guide).toHaveCount(0);
  if (page.viewportSize()!.width <= 700) {
    await page.setViewportSize({ width: 568, height: 320 });
    await page.goto('/#walkthrough');
    await expect(page.locator('#hero-checkpoint')).toBeInViewport({ ratio: 1 });
    await expect(guide.locator('.walk-actions .primary')).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'Draft a page', exact: true })).toBeInViewport({
      ratio: 1,
    });
  }
});

test('keyboard navigation respects real controls and Escape closes an open sheet first', async ({
  page,
}) => {
  await page.goto('/#walkthrough');
  const guide = page.getByRole('region', { name: 'Site walkthrough' });
  const current = guide.locator('[aria-current=step]');
  await current.focus();
  await page.keyboard.press('ArrowRight');
  await expect(current).toHaveText('Main AI');
  await expect(current).toBeFocused();
  await page.keyboard.press('End');
  await expect(current).toHaveText('Run');
  await page.keyboard.press('Home');
  await expect(current).toHaveText('Handoff');
  await guide.getByRole('button', { name: 'Step 4 of 5, Setup' }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(current).toHaveText('Specialty');
  await expect(current).toBeFocused();
  await guide.getByRole('button', { name: 'Step 3 of 5, Specialty' }).click();
  await page.getByRole('button', { name: 'Custom helper', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(guide).toBeVisible();
  await expect(current).toHaveText('Specialty');
  await guide.locator('.walk-actions .button.primary').click();
  await expect(guide.locator('#walk-title')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(guide.getByRole('button', { name: 'Try this step' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.checkpoints button[aria-pressed=true]')).toBeFocused();
  await page.keyboard.press('Space');
  await page.locator('.cost-comparison summary').press('Enter');
  await page.locator('#token-split').press('ArrowRight');
  await expect(page.locator('#token-split')).toHaveValue('21');
  const returnButton = page.getByRole('button', { name: 'Back to walkthrough' });
  const lastEstimateControl = page.locator('#estimate button:visible:not(:disabled)').last();
  await lastEstimateControl.focus();
  await page.keyboard.press('Tab');
  await expect(returnButton).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(guide.locator('#walk-title')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(guide).toHaveCount(0);
  await expect(page.locator('.checkpoints button[aria-pressed=true]')).toBeFocused();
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
  const guide = page.getByRole('region', { name: 'Site walkthrough' });
  await expect(guide.locator('#walk-hint')).toContainText('helper handles');
  await guide.getByRole('button', { name: 'Step 5 of 5, Run' }).click();
  await expect(guide.locator('#walk-hint')).toContainText('full task to Muse Ember');
  await expect(page.locator('#starter-goal')).toHaveValue('An existing draft.');
  await guide.locator('#walk-title').focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('#starter-goal')).toBeFocused();
  await guide.getByRole('button', { name: 'Finish walkthrough', exact: true }).click();
  await expect(page.locator('#token-split')).toHaveValue('0');
  await expect(
    page.locator('#estimate').getByRole('button', { name: 'Hands-on', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  expect(new URL(page.url()).search).toBe(query);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(local);
});

test('an empty helper list has an honest path back to a real estimate', async ({ page, audit }) => {
  await page.goto('/#walkthrough');
  const guide = page.getByRole('region', { name: 'Site walkthrough' });
  await guide.getByRole('button', { name: 'Step 3 of 5, Specialty' }).click();
  await page.locator('#harness-filter').selectOption('Codex CLI');
  await expect(guide.locator('#walk-hint')).toContainText('no matching helpers');
  await guide.locator('.walk-actions .button.primary').click();
  await expect(guide.locator('#walk-hint')).toContainText('choose a helper');
  await guide.locator('.walk-actions .button.primary').click();
  await expect(page.locator('.starter')).toHaveCount(0);
  await expect(guide.locator('#walk-hint')).toContainText('Explore each tool');
  await guide.getByRole('button', { name: 'Step 3 of 5, Specialty' }).click();
  await page.getByRole('button', { name: 'Show all helpers' }).click();
  await expect(guide.locator('#walk-hint')).toContainText('Haiku');
  await guide.getByRole('button', { name: 'Step 4 of 5, Setup' }).click();
  await expect(page.locator('#token-split')).toHaveValue('20');
  await audit();
});

test('leaving the focused guide brings back the full workbench', async ({ page }) => {
  await page.goto('/#workbench');
  await page.getByRole('button', { name: 'Take a walkthrough' }).click();
  const guide = page.getByRole('region', { name: 'Site walkthrough' });
  await expect(page.getByRole('link', { name: 'Find my swarm' })).toHaveCount(0);
  await guide.getByRole('button', { name: 'Step 5 of 5, Run' }).click();
  await expect(page.getByRole('link', { name: 'OpenCode', exact: true })).toHaveCount(0);
  await page.locator('.walk-tools summary').click();
  await expect(page.getByRole('link', { name: 'OpenCode', exact: true })).toBeVisible();
  await guide.getByRole('link', { name: 'SwarmPair home' }).click();
  await expect(guide).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Take a walkthrough' })).toBeFocused();
  await expect(page.getByRole('link', { name: 'Find my swarm' })).toBeVisible();
  expect(new URL(page.url()).hash).toBe('');
  await page.goto('/');
  await expect(guide).toHaveCount(0);
});

test('chapter transitions can be interrupted and respect reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#walkthrough');
  await expect(page.locator('#walk-main')).toBeVisible();
  await page.evaluate(() => {
    for (const id of ['walk-main', 'walk-estimate', 'walk-helper'])
      document.getElementById(id)!.click();
  });
  await expect(page.locator('.guided-view')).toHaveAttribute('data-chapter', 'helper');
  await expect(page.locator('#helpers')).toBeVisible();
  await page.evaluate(() => {
    document.getElementById('walk-estimate')!.click();
    document.querySelector<HTMLButtonElement>('.walk-exit')!.click();
  });
  await expect(page.locator('.guided-view')).toHaveCount(0);
  await page.getByRole('button', { name: 'Take a walkthrough' }).click();
  await expect(page.locator('.guided-view')).toHaveAttribute('data-chapter', 'handoff');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#walk-estimate').click();
  await expect(page.locator('#estimate')).toBeVisible();
  expect(
    await page
      .locator('.walk-chapters')
      .evaluate((el) => getComputedStyle(el, '::after').transitionDuration),
  ).toBe('0s');
});

test('the guide works when native view transitions are unavailable', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(document, 'startViewTransition', { value: undefined }),
  );
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#walkthrough');
  await page.getByRole('button', { name: 'Pick a main AI', exact: true }).click();
  await expect(page.locator('#planner')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Pick your main AI.' })).toBeVisible();
  await page.getByRole('button', { name: 'Step 5 of 5, Run' }).click();
  await expect(page.locator('#starter-goal')).toBeVisible();
});

test('the walkthrough loads on demand and warming it never starts it', async ({ page }) => {
  const guideAssets: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (
      /\/Walkthrough(?:-[^/]+\.(?:css|js)|\.tsx)$/.test(path) ||
      path.endsWith('/styles/walkthrough.css')
    )
      guideAssets.push(path);
  });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  expect(guideAssets).toHaveLength(0);
  const launch = page.getByRole('button', { name: 'Take a walkthrough' });
  await launch.focus();
  await expect.poll(() => guideAssets.length).toBeGreaterThan(0);
  await expect(page.locator('.guided-view')).toHaveCount(0);
  await launch.press('Enter');
  await expect(page.locator('#walk-title')).toBeVisible();
  await expect(page.locator('#handoff')).toBeVisible();
});
