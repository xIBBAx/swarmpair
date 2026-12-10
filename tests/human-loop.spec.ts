import { expect, type Page } from '@playwright/test';
import { checkWidth, test } from './browser';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const repoNames = [
  'aaif-goose/goose',
  'anomalyco/opencode',
  'humanlayer/humanlayer',
  'jcarlosrodicio/opencode-agent-orchestration-kit',
  'Aider-AI/aider',
  'cline/cline',
];

async function dragSplit(page: Page, mobile: boolean) {
  const slider = page.getByRole('slider', { name: /Token split/ });
  // Scroll instantly so touch coordinates stay valid for the whole gesture.
  await slider.evaluate((el) =>
    el.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  const box = (await slider.boundingBox())!;
  const y = Math.round(box.y + box.height / 2);
  const start = Math.round(box.x + 7 + (box.width - 14) / 3);
  const end = Math.round(box.x + box.width - 7);
  if (mobile) {
    const session = await page.context().newCDPSession(page);
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: start, y }],
    });
    for (let step = 1; step <= 8; step++) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: start + ((end - start) * step) / 8, y }],
      });
    }
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await session.detach();
  } else {
    await page.mouse.move(start, y);
    await page.mouse.down();
    await page.mouse.move(end, y, { steps: 8 });
    await page.mouse.up();
  }
  await expect(slider).toHaveValue('50');
}

for (const [name, width, height] of [
  ['desktop', 1440, 900],
  ['mobile', 390, 844],
] as const) {
  test.describe(name, () => {
    const mobile = name === 'mobile';
    test.use({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
    });

    test('the human gate, both bot screens and the handoff follow the selected task', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto('/');
      await expect(
        page.getByRole('heading', {
          level: 1,
          name: 'Pair a smart AI with a fast helper.',
        }),
      ).toBeVisible();
      await page.getByRole('button', { name: 'Watch a handoff' }).click();
      const relay = page.locator('.relay-active');
      await relay.getByRole('button', { name: 'Step in' }).click();
      await relay.locator('.practice-plan summary').click();
      const approve = relay.getByRole('button', {
        name: 'Approve plan & hand off →',
      });
      await expect(approve).toBeVisible();
      await expect(
        relay.getByRole('button', { name: 'Preview', exact: true }),
      ).toBeVisible();
      await expect(relay.locator('.practice-plan ol li')).toHaveCount(3);
      await expect(relay.locator('[data-role="main"]')).toHaveAttribute(
        'data-face',
        'planning',
      );
      await expect(relay.locator('[data-role="helper"]')).toHaveAttribute(
        'data-face',
        'idle',
      );
      await expect(relay.locator('.cord-pulse.transmitting')).toHaveCount(0);
      await page
        .getByRole('button', { name: 'Turn 40 messy notes into a report' })
        .click();
      await relay.locator('.practice-plan summary').click();
      await expect(relay).toContainText('Group the 40 notes by theme');
      await approve.click();
      await expect(relay.locator('.cord-pulse')).toHaveCSS(
        'animation-name',
        'cable-current',
      );
      await expect(relay.locator('[data-role="helper"]')).toHaveAttribute(
        'data-face',
        'working',
      );
      await expect(relay.locator('.relay-status')).toContainText(
        'Ready for your final check',
      );
      await expect(relay.locator('.relay-status')).toContainText(
        'estimated text cost is 79% lower',
      );
      await expect(relay.locator('[data-face="happy"]')).toHaveCount(2);
      await relay
        .getByRole('button', { name: 'Mark final check complete' })
        .click();
      await expect(relay.getByRole('status')).toContainText(
        'Final check complete',
      );
      await page.getByRole('button', { name: 'Sample field report' }).click();
      await expect(relay).toHaveAttribute('data-beat', 'reviewed');
      await relay.getByRole('button', { name: /Change one detail/ }).click();
      await relay
        .getByRole('button', { name: 'Most mentioned', exact: true })
        .click();
      await expect(relay).toHaveAttribute('data-beat', 'reviewed');
      await relay
        .getByRole('button', { name: 'Accessibility', exact: true })
        .click();
      await expect(relay).toHaveAttribute('data-beat', 'done');
      await relay
        .getByRole('button', { name: 'Mark final check complete' })
        .click();
      await relay.getByRole('button', { name: 'Replay handoff' }).click();
      await expect(approve).toBeVisible();
      await page.getByRole('button', { name: 'Hands-on', exact: true }).click();
      await page
        .getByRole('button', { name: 'Fix & format a 20-file project' })
        .click();
      await relay
        .getByRole('button', {
          name: 'Approve the plan at the cord checkpoint',
        })
        .click();
      await expect(relay.getByRole('status')).toContainText(
        'remaining 19 files',
      );
      await relay.getByRole('button', { name: 'Approve this edit' }).click();
      await expect(relay.getByRole('status')).toContainText(
        'Ready for your final check',
      );
      await relay.locator('.practice-plan summary').click();
      await relay.getByRole('button', { name: 'Auto-handoff' }).click();
      await expect(
        page.getByRole('button', { name: 'Light touch', exact: true }),
      ).toHaveAttribute('aria-pressed', 'true');
      await expect(relay.getByRole('status')).toContainText(
        'Ready for your final check',
      );
      await relay.getByRole('button', { name: 'Ask me first' }).click();
      await expect(approve).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Balanced', exact: true }),
      ).toHaveAttribute('aria-pressed', 'true');
      await checkWidth(page, relay);
      await page.getByRole('button', { name: 'Close handoff example' }).click();
      await expect(
        page.getByRole('button', { name: 'Fix & format a 20-file project' }),
      ).toBeFocused();
    });

    test('the live dock reflects physical slider input, models, checkpoints and saves', async ({
      page,
    }) => {
      await page.goto('/');
      const dock = page.locator('#estimate');
      const console = dock.locator('.bot-console');
      const main = console.locator('[data-role="main"]');
      const helper = console.locator('[data-role="helper"]');
      const before = await dock.locator('.estimate-totals strong').innerText();
      const initialTempo = await console.evaluate((el) =>
        getComputedStyle(el).getPropertyValue('--cursor-cycle'),
      );
      const glow = Number(
        await main.locator('.antenna-lamp').getAttribute('opacity'),
      );
      const dial = await helper
        .locator('.helper-dial')
        .getAttribute('transform');
      const signal = Number(
        await console.locator('.cord-pulse').getAttribute('opacity'),
      );
      await dragSplit(page, mobile);
      await expect(main.locator('.activity-bar')).toHaveAttribute(
        'width',
        '17.5',
      );
      await expect(helper.locator('.activity-bar')).toHaveAttribute(
        'width',
        '17.5',
      );
      await expect(main).toHaveAttribute('data-face', 'focus');
      expect(
        Number(await main.locator('.antenna-lamp').getAttribute('opacity')),
      ).toBeGreaterThan(glow);
      expect(
        Number(await console.locator('.cord-pulse').getAttribute('opacity')),
      ).toBeLessThan(signal);
      await expect(helper.locator('.helper-dial')).not.toHaveAttribute(
        'transform',
        dial!,
      );
      expect(
        parseFloat(
          await console.evaluate((el) =>
            getComputedStyle(el).getPropertyValue('--cursor-cycle'),
          ),
        ),
      ).toBeGreaterThan(parseFloat(initialTempo));
      await expect(dock.locator('.estimate-totals strong')).not.toHaveText(
        before,
      );
      await page.getByRole('slider', { name: /Token split/ }).press('Home');
      await expect(helper).toHaveAttribute('data-share', '95');
      expect(
        Number(await console.locator('.cord-pulse').getAttribute('opacity')),
      ).toBeGreaterThan(signal);
      for (const [level, count] of [
        ['Hands-on', 3],
        ['Light touch', 1],
        ['Balanced', 2],
      ] as const) {
        await dock.getByRole('button', { name: level, exact: true }).click();
        await expect(
          console.locator('.checkpoint-node circle[fill="#a5651e"]'),
        ).toHaveCount(count);
      }
      await page
        .getByRole('button', { name: 'Compare Claude Sonnet 5.5', exact: true })
        .click();
      await expect(console).toContainText('SONNET 5.5');
      await expect(console).toContainText('PRECISION');
      await page
        .getByRole('button', { name: 'Compare Muse Ember 1.1', exact: true })
        .click();
      await expect(console).toContainText('FAST TEMPO');
      await page
        .getByRole('button', { name: 'Save Muse Ember 1.1', exact: true })
        .click();
      await expect(console.locator('[data-face="heart"]')).toHaveCount(2);
      await page
        .getByRole('button', { name: 'Choose a helper', exact: true })
        .click();
      await expect(page.locator('.helper-heading .bot-body')).toHaveAttribute(
        'data-face',
        'idle',
      );
      await page
        .getByRole('button', { name: 'Choose a helper', exact: true })
        .click();
      await page
        .getByRole('button', { name: 'Choose a main AI', exact: true })
        .click();
      await expect(page.locator('#workbench .bot-body')).toHaveAttribute(
        'data-face',
        'idle',
      );
      await page
        .getByRole('button', { name: 'Choose a main AI', exact: true })
        .click();
      const tools = page.locator('#run-tools');
      const beforeMatches = await tools
        .locator('[data-match="true"] h3')
        .allTextContents();
      await page
        .getByRole('button', { name: /GPT-6.2 Astra/ })
        .first()
        .click();
      await page
        .getByRole('button', { name: 'Compare GPT-6.2 Sol', exact: true })
        .click();
      await expect(console).toContainText('GPT-6.2 ASTRA');
      await expect(console).toContainText('GPT-6.2 SOL');
      expect(
        await tools.locator('[data-match="true"] h3').allTextContents(),
      ).not.toEqual(beforeMatches);
      await page
        .getByRole('button', { name: 'Writing & Research', exact: true })
        .click();
      await expect(page.locator('.helper-card')).toHaveCount(6);
      expect(
        await page.locator('.helper-card[data-lens-fit="true"]').count(),
      ).toBeGreaterThan(0);
      await page.getByRole('button', { name: 'Table view' }).click();
      await expect(page.locator('.helper-table tbody tr')).toHaveCount(6);
      await page.getByRole('button', { name: 'List view' }).click();
      await dock.getByRole('button', { name: 'Adjust workload' }).click();
      const tuning = page.getByRole('dialog', { name: 'Adjust workload' });
      await tuning.locator('#cache-hit-slider').press('End');
      await expect(tuning.locator('.bot-console')).toHaveAttribute(
        'data-sending',
        'true',
      );
      await checkWidth(page, tuning);
      await page.keyboard.press('Escape');
      await checkWidth(page, dock);
    });

    test('the six tool links, format filters and setup guides belong to the displayed project', async ({
      page,
    }) => {
      await page.goto('/');
      const directory = page.locator('#run-tools');
      const cards = directory.locator('.tool-card');
      await expect(cards).toHaveCount(6);
      for (const [index, repo] of repoNames.entries()) {
        const card = cards.nth(index);
        const link = card.locator('h3 a');
        await expect(link).toHaveAttribute(
          'href',
          'https://github.com/' + repo,
        );
        await expect(link).toHaveAttribute('target', '_blank');
        await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        await expect(card.locator('.tool-format small')).toHaveText(
          index === 1 ? 'MIT' : 'Apache-2.0',
        );
        await card.locator('summary').click();
        await expect(
          card.getByRole('link', { name: 'Open setup guide' }),
        ).toBeVisible();
        await checkWidth(page, card);
      }
      await directory
        .getByRole('button', { name: 'Desktop / Everyone' })
        .click();
      await expect(cards).toHaveCount(3);
      await directory.getByRole('button', { name: 'Terminal & IDE' }).click();
      await expect(cards).toHaveCount(5);
      await directory.getByRole('button', { name: 'All', exact: true }).click();
      await expect(cards).toHaveCount(6);
      for (const [mainName, helperName, repo] of [
        ['Claude Opus 5.5', 'Claude Sonnet 5.5', 'anthropics/claude-code'],
        ['GPT-6.2 Astra', 'GPT-6.2 Sol', 'openai/codex'],
      ]) {
        await page
          .locator('#main-options button')
          .filter({ hasText: mainName })
          .click();
        await page
          .locator('.helper-card')
          .filter({
            has: page.getByRole('heading', { name: helperName, exact: true }),
          })
          .getByRole('button', { name: 'Details & setup' })
          .click();
        const detail = page.getByRole('dialog');
        await detail.locator('summary').last().click();
        await expect(
          detail.locator(`a[href="https://github.com/${repo}"]`).last(),
        ).toBeVisible();
        const config = JSON.parse(
          await detail.locator('pre code').last().innerText(),
        );
        expect(config.agents.planner.permissions).toContainEqual({
          action: 'subagent',
          resource: 'worker',
          effect: 'ask',
        });
        await checkWidth(page, detail);
        await page.keyboard.press('Escape');
      }
    });

    test('pair and poll download distinct Retina PNGs in both themes with the selected rule', async ({
      page,
    }, testInfo) => {
      await page.goto('/');
      await page.getByRole('button', { name: 'Hands-on', exact: true }).click();
      await page.getByRole('button', { name: 'Export card' }).click();
      const modal = page.getByRole('dialog', { name: 'Share your comparison' });
      const hashes = new Set<string>();
      for (const [mode, title] of [
        ['pair', 'Share My Pair'],
        ['poll', 'Ask Community Poll'],
      ] as const) {
        await modal.getByRole('button', { name: title }).click();
        await expect(modal.getByRole('img')).toHaveAccessibleName(
          mode === 'pair'
            ? /I pair Claude Opus 5.5 \+ Muse Ember 1.1 — 79% less cost/
            : /Using Claude Opus 5.5\? Which fast helper/,
        );
        for (const [theme, label, background] of [
          ['light', 'Buttermilk Light', '251,249,242'],
          ['dark', 'Forest Ink Dark', '20,41,30'],
        ] as const) {
          await modal.getByRole('button', { name: label }).click();
          const [download] = await Promise.all([
            page.waitForEvent('download'),
            modal
              .getByRole('button', { name: 'Download PNG', exact: true })
              .click(),
          ]);
          const dest = testInfo.outputPath(mode + '-' + theme + '.png');
          await download.saveAs(dest);
          expect(download.suggestedFilename()).toContain(mode + '-' + theme);
          const png = await readFile(dest);
          expect(png.subarray(1, 4).toString()).toBe('PNG');
          expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([
            2400, 1350,
          ]);
          hashes.add(createHash('sha256').update(png).digest('hex'));
          const palette = await modal.locator('canvas').evaluate((canvas) => {
            const ctx = canvas.getContext('2d')!;
            const sample = (x: number, y: number) =>
              [...ctx.getImageData(x, y, 1, 1).data].slice(0, 3).join(',');
            const art = ctx.getImageData(148, 532, 1172, 365).data;
            const colors = new Set<string>();
            for (let i = 0; i < art.length; i += 4)
              colors.add(art[i] + ',' + art[i + 1] + ',' + art[i + 2]);
            return {
              bg: sample(2, 2),
              main: colors.has('232,225,201'),
              helper: colors.has('167,203,178'),
              gate: colors.has('241,223,176'),
            };
          });
          expect(palette).toEqual({
            bg: background,
            main: true,
            helper: true,
            gate: true,
          });
          await expect(modal.getByRole('status')).toContainText(
            'PNG downloaded.',
          );
          await expect(
            modal.locator('.export-receipt [data-face="check"]'),
          ).toHaveCount(2);
          await checkWidth(page, modal);
        }
      }
      expect(hashes.size).toBe(4);
      const [shortlist] = await Promise.all([
        page.waitForEvent('download'),
        modal.getByRole('button', { name: /Download shortlist/ }).click(),
      ]);
      expect(shortlist.suggestedFilename()).toContain('shortlist');
    });
  });
}
