import { readFile } from 'node:fs/promises';
import { expect, type Locator, type Page } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { checkWidth, test } from './browser';

const preference = 'swarmpair_review_preference_v1';
const reportName = 'Turn 40 messy notes into a report';
const cleanupName = 'Fix & format a 20-file project';

async function downloadFrom(page: Page, trigger: Locator, filename: string) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    trigger.click(),
  ]);
  expect(download.suggestedFilename()).toBe(filename);
  return readFile((await download.path())!);
}

for (const [name, width, height] of [
  ['desktop', 1440, 900],
  ['mobile', 390, 844],
] as const) {
  test.describe(name + ' practice', () => {
    test.use({
      viewport: { width, height },
      isMobile: name === 'mobile',
      hasTouch: name === 'mobile',
    });

    test('watch plays once on request, can pause or skip, and leaves human approvals untouched', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.clock.install();
      await page.goto('/');
      const relay = page.locator('.relay-active');
      const watch = page.getByRole('button', { name: 'Watch a handoff' });
      await expect(watch).toHaveAttribute('aria-expanded', 'false');
      await expect(relay).toHaveCount(0);
      await watch.click();
      await relay.getByRole('button', { name: 'Pause', exact: true }).click();
      await expect(relay).toHaveAttribute('data-paused', 'true');
      const heldBeat = await relay.getAttribute('data-beat');
      await page.clock.runFor(4500);
      await expect(relay).toHaveAttribute('data-beat', heldBeat!);
      await relay.getByRole('button', { name: 'Resume', exact: true }).click();
      await page.clock.runFor(5500);
      await expect(relay).toHaveAttribute('data-beat', 'done');
      await expect(relay.locator('.relay-status')).toContainText(
        'Example ready',
      );
      await expect(
        relay.getByRole('button', { name: 'Mark final check complete' }),
      ).toHaveCount(0);
      await page.clock.runFor(8000);
      await expect(relay).toHaveAttribute('data-beat', 'done');
      await relay.getByRole('button', { name: 'Replay', exact: true }).click();
      await relay.getByRole('button', { name: 'Show result now' }).click();
      await expect(
        page.getByRole('region', { name: 'Work sample' }),
      ).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(watch).toBeFocused();
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await watch.click();
      await expect(relay).toHaveAttribute('data-beat', 'done');
      await expect(
        relay.getByRole('button', { name: 'Replay', exact: true }),
      ).toHaveCount(0);
      await expect(
        page.getByRole('button', { name: 'Balanced', exact: true }),
      ).toHaveAttribute('aria-pressed', 'true');
      expect(
        await page.evaluate((key) => localStorage.getItem(key), preference),
      ).toBeNull();
    });

    test('the bakery download follows the owner note, reading order, and undo', async ({
      page,
      context,
    }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.goto('/');
      const direct = page.getByRole('button', { name: 'Sample bakery page' });
      await direct.click();
      const sample = page.getByRole('region', { name: 'Work sample' });
      await expect(sample).toBeFocused();
      const article = sample.getByRole('article', {
        name: 'Sample bakery website',
      });
      const headings = article.getByRole('heading', { level: 5 });
      await expect(headings).toHaveText(['On the shelf', 'Come by']);
      await sample.getByRole('button', { name: 'Source', exact: true }).click();
      await expect(sample.getByLabel('Sample source material')).toContainText(
        'Sunday is undecided',
      );
      await sample.getByRole('button', { name: /Change one detail/ }).click();
      await sample
        .getByRole('button', { name: 'Opening hours', exact: true })
        .click();
      await expect(headings).toHaveText(['Come by', 'On the shelf']);
      const html = (
        await downloadFrom(
          page,
          sample.getByRole('button', { name: 'Download HTML' }),
          'little-fold-bakery.html',
        )
      ).toString();
      const offline = await context.newPage();
      await offline.route('**/*', (route) => route.abort());
      try {
        await offline.setContent(html);
        await expect(offline.getByRole('heading', { level: 1 })).toHaveText(
          'Little Fold',
        );
        await expect(offline.getByRole('heading', { level: 2 })).toHaveText([
          'Come by',
          'On the shelf',
        ]);
        expect(await offline.locator('main').textContent()).toBe(
          await article.textContent(),
        );
        expect(await offline.locator('script, link, img, iframe').count()).toBe(
          0,
        );
        await expect(offline.locator('body')).not.toContainText('Sunday');
        await expect(offline.locator('body')).toContainText('8am–3pm');
        await checkWidth(offline);
      } finally {
        await offline.close();
      }
      await page.bringToFront();
      await sample.getByRole('button', { name: 'Copy handoff brief' }).click();
      await expect(sample.getByRole('status')).toHaveText(
        'Handoff brief copied.',
      );
      const brief = await page.evaluate(() => navigator.clipboard.readText());
      for (const needle of [
        'Claude Opus 5.5',
        'Muse Ember 1.1',
        'Balanced',
        'Opening hours',
        'Sunday is undecided',
        '20/80 split',
        'little-fold-bakery.html',
      ])
        expect(brief).toContain(needle);
      await page.getByRole('button', { name: cleanupName }).click();
      await page
        .getByRole('button', { name: 'Plan & build a website' })
        .click();
      await expect(headings).toHaveText(['Come by', 'On the shelf']);
      await sample.getByRole('button', { name: /Change one detail/ }).click();
      await sample.getByRole('button', { name: 'Undo', exact: true }).click();
      await expect(headings).toHaveText(['On the shelf', 'Come by']);
      await checkWidth(page, sample);
    });

    test('report findings trace to individual notes and the exported notebook', async ({
      page,
    }) => {
      await page.goto('/');
      await page.getByRole('button', { name: reportName }).click();
      const sample = page.getByRole('region', { name: 'Work sample' });
      const rows = sample
        .getByRole('group', { name: 'Explore findings by theme' })
        .getByRole('button');
      await expect(rows.locator('span')).toHaveText([
        'Wayfinding',
        'Scheduling',
        'Booking',
        'Accessibility',
      ]);
      await expect(rows.locator('strong')).toHaveText(['14', '11', '9', '6']);
      await rows.nth(2).click();
      await expect(
        sample.getByRole('button', { name: 'Note 3' }),
      ).toBeVisible();
      await sample.getByRole('button', { name: /Change one detail/ }).click();
      await sample
        .getByRole('button', { name: 'Accessibility', exact: true })
        .click();
      await expect(rows.first()).toHaveText('Accessibility6');
      await sample.getByRole('button', { name: 'Note 4' }).click();
      await expect(
        sample.getByRole('heading', { name: 'Source note 4' }),
      ).toBeVisible();
      await expect(sample.locator('blockquote')).toHaveText(
        'Asked for a seat while waiting.',
      );
      await sample.getByRole('button', { name: 'Read all 40 notes' }).click();
      const notebook = (
        await sample.getByLabel('Sample source material').innerText()
      ).split('\n');
      expect(notebook).toHaveLength(40);
      const notes = notebook.map((line, i) => {
        const match = line.match(/^\[(\d+)\] (.+?) · (.+)$/)!;
        expect(Number(match[1])).toBe(i + 1);
        return { id: match[1], theme: match[2], text: match[3] };
      });
      const markdown = (
        await downloadFrom(
          page,
          sample.getByRole('button', { name: 'Download Markdown' }),
          'open-studio-report.md',
        )
      ).toString();
      expect(markdown.split('\n').find((line) => line.startsWith('## '))).toBe(
        '## Accessibility · 6 of 40 notes',
      );
      for (const theme of [
        'Accessibility',
        'Wayfinding',
        'Scheduling',
        'Booking',
      ]) {
        const group = notes.filter((note) => note.theme === theme);
        const section = markdown
          .split('## ' + theme + ' · ')[1]
          .split('\n## ')[0];
        expect(section).toContain(group.length + ' of 40 notes');
        expect(section).toContain(
          '**Source notes**  ' + group.map((note) => note.id).join(', '),
        );
        expect(section).toContain(
          '“' + group[0].text + '” (Note ' + group[0].id + ')',
        );
      }
      for (const note of notes)
        expect(markdown).toContain(
          note.id + '. [' + note.theme + '] ' + note.text,
        );
      await checkWidth(page, sample);
    });

    test('both versions of the project ZIP preserve all twenty original listings', async ({
      page,
    }) => {
      await page.goto('/');
      await page.getByRole('button', { name: cleanupName }).click();
      const sample = page.getByRole('region', { name: 'Work sample' });
      const picker = sample.getByRole('combobox', {
        name: 'Choose a sample file',
      });
      await sample.getByRole('button', { name: 'Source', exact: true }).click();
      const files = await picker.locator('option').allTextContents();
      expect(new Set(files).size).toBe(20);
      const originals = new Map<
        string,
        { title: string; room_label: string; start: string }
      >();
      for (const [i, file] of files.entries()) {
        await picker.selectOption(String(i));
        originals.set(
          file,
          JSON.parse(await sample.getByLabel('Original JSON').innerText()),
        );
      }
      const downloadButton = sample.getByRole('button', {
        name: 'Download ZIP',
      });
      const formatted = unzipSync(
        await downloadFrom(page, downloadButton, 'workshop-listings.zip'),
      );
      await sample.getByRole('button', { name: /Change one detail/ }).click();
      await sample
        .getByRole('button', { name: 'Also rename room_label' })
        .click();
      const revised = unzipSync(
        await downloadFrom(page, downloadButton, 'workshop-listings.zip'),
      );
      expect(Object.keys(revised).sort()).toEqual([...files].sort());
      expect(Object.keys(formatted).sort()).toEqual([...files].sort());
      for (const [file, original] of originals) {
        expect(strFromU8(formatted[file])).toBe(
          JSON.stringify(original, null, 2) + '\n',
        );
        expect(JSON.parse(strFromU8(revised[file]))).toEqual({
          title: original.title,
          room: original.room_label,
          start: original.start,
        });
      }
      expect(strFromU8(revised[files[19]]).trimEnd()).toBe(
        await sample.getByLabel('Revised JSON').innerText(),
      );
      await sample.getByRole('button', { name: 'Undo', exact: true }).click();
      await expect(sample.getByLabel('Revised JSON')).toContainText(
        '"room_label"',
      );
      await checkWidth(page, sample);
    });

    test('word pricing and a personal brief track the selected pair and saved review setting', async ({
      page,
      context,
    }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.goto('/');
      await page.locator('.budget-note summary').click();
      const input = page.getByLabel('Total English words read and written');
      const answer = page.locator('#word-estimate-answer');
      await expect(answer).toContainText('Pair $0.010522');
      await expect(answer).toContainText('Main alone $0.0492');
      await input.fill('750,000');
      await expect(answer).toContainText('Pair $1.05216');
      await expect(answer).toContainText('1,000,000 tokens');
      await page.getByRole('slider', { name: /Token split/ }).press('End');
      await expect(answer).not.toContainText('$1.05216');
      for (const invalid of [
        '',
        '0',
        '-1',
        '1.25',
        '15,00',
        '9007199254740992',
      ]) {
        await input.fill(invalid);
        await expect(input).toHaveAttribute('aria-invalid', 'true');
        await expect(answer).toHaveText(
          'Enter a positive whole word count, such as 7,500.',
        );
      }
      await input.fill('1');
      await expect(input).toHaveAttribute('aria-invalid', 'false');
      await expect(answer).toContainText('About 1 token');
      await page.locator('.personal-brief summary').click();
      const form = page.locator('.personal-brief');
      const copy = form.getByRole('button', {
        name: 'Copy brief',
        exact: true,
      });
      await expect(copy).toBeDisabled();
      const goal = 'Edit my draft and preserve the quotes exactly.';
      await form.getByRole('textbox').fill(goal);
      await page
        .getByRole('button', { name: 'Compare Claude Sonnet 5.5', exact: true })
        .click();
      await page.getByRole('button', { name: 'Hands-on', exact: true }).click();
      await expect(form.getByRole('textbox')).toHaveValue(goal);
      await copy.click();
      await expect(form.getByRole('status')).toContainText('Brief copied');
      const brief = await page.evaluate(() => navigator.clipboard.readText());
      for (const needle of [
        goal,
        'Claude Opus 5.5',
        'Claude Sonnet 5.5',
        'Hands-on',
        'Ask me before each substantial edit',
      ])
        expect(brief).toContain(needle);
      expect(
        (
          await downloadFrom(
            page,
            form.getByRole('button', { name: 'Download brief' }),
            'swarmpair-handoff.md',
          )
        ).toString(),
      ).toBe(brief);
      expect(
        await page.evaluate(
          () => JSON.stringify(localStorage) + JSON.stringify(sessionStorage),
        ),
      ).not.toContain(goal);
      await checkWidth(page, form);
      await page.reload();
      await expect(
        page.getByRole('button', { name: 'Hands-on', exact: true }),
      ).toHaveAttribute('aria-pressed', 'true');
      await page.goto(
        '/?pair=claude-opus-5.5__muse-ember-1.1&oversight=light-touch',
      );
      await expect(
        page.getByRole('button', { name: 'Light touch', exact: true }),
      ).toHaveAttribute('aria-pressed', 'true');
      expect(
        await page.evaluate((key) => localStorage.getItem(key), preference),
      ).toBe('hands-on');
      await page.goto('/');
      page.once('dialog', (dialog) => dialog.accept());
      await page.getByRole('button', { name: 'Reset local activity' }).click();
      await expect(
        page.getByRole('button', { name: 'Balanced', exact: true }),
      ).toHaveAttribute('aria-pressed', 'true');
      expect(
        await page.evaluate((key) => localStorage.getItem(key), preference),
      ).toBeNull();
    });
  });
}

test('samples and personal briefs stay usable when storage and clipboard are unavailable', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new DOMException('Storage disabled', 'SecurityError');
      },
    });
    Object.defineProperty(navigator, 'clipboard', { get: () => undefined });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Light touch', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Light touch', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Saved on this device')).toHaveCount(0);
  await page.getByRole('button', { name: reportName }).click();
  await page.getByRole('button', { name: 'Copy handoff brief' }).click();
  await expect(
    page.getByRole('textbox', { name: 'Handoff brief to copy' }),
  ).toHaveValue(/Light touch/);
  await page.locator('.personal-brief summary').click();
  await page.locator('#personal-goal').fill('Draft a reading list.');
  await page.getByRole('button', { name: 'Copy brief', exact: true }).click();
  await expect(page.locator('.personal-brief [role=status]')).toContainText(
    'Use Download brief',
  );
  expect(
    (
      await downloadFrom(
        page,
        page.getByRole('button', { name: 'Download brief' }),
        'swarmpair-handoff.md',
      )
    ).toString(),
  ).toContain('Draft a reading list.');
});
