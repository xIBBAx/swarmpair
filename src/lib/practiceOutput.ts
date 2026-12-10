import {
  bakery,
  formatListing,
  listings,
  PRACTICE_TASKS,
  reportSections,
  researchNotes,
  type PracticeId,
} from '../data/practice';
import { OVERSIGHT, type Oversight } from '../data/workbench';
import type { EnrichedPairing, WorkloadAssumptions } from '../types/swarmpair';
import { formatAssumptionsSummary, formatUsdAudit } from './economics';
import { downloadBlob } from './download';
import bakeryStyles from '../components/bakery-sample.css?inline';

function textHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export function bakeryContent(hoursFirst: boolean, standalone = false) {
  const title = standalone ? 'h1' : 'h4';
  const subtitle = standalone ? 'h2' : 'h5';
  const section = (
    heading: string,
    rows: readonly (readonly [string, string])[],
  ) =>
    `<section><${subtitle} class="bakery-subtitle">${heading}</${subtitle}><dl>${rows
      .map(
        ([label, value]) =>
          `<div><dt>${textHtml(label)}</dt><dd>${textHtml(value)}</dd></div>`,
      )
      .join('')}</dl></section>`;
  const menu = section('On the shelf', bakery.menu);
  const hours = section('Come by', bakery.hours);
  return `<div class="bakery-content"><header><p>${textHtml(bakery.kind)}</p><${title} class="bakery-title">${textHtml(bakery.name)}</${title}></header><div class="bakery-columns">${hoursFirst ? hours + menu : menu + hours}</div><footer>A fictional bakery page from SwarmPair’s practice workbench.</footer></div>`;
}

function bakeryPage(hoursFirst: boolean) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Little Fold · Sample bakery page</title>
<style>body{margin:0;background:#f7ebd5}${bakeryStyles}</style></head><body><main class="bakery-page">${bakeryContent(hoursFirst, true)}</main></body></html>\n`;
}

export function reportMarkdown(accessFirst: boolean) {
  const sections = reportSections(accessFirst);
  return [
    '# Open studio field report',
    '',
    `A worked example from ${researchNotes.length} fictional notes. Each note has one theme, and a person could appear in several notes.`,
    '',
    ...sections.flatMap(({ theme, notes, takeaway, nextStep }) => [
      `## ${theme} · ${notes.length} of ${researchNotes.length} notes`,
      '',
      takeaway,
      '',
      `“${notes[0].text}” (Note ${notes[0].id})`,
      '',
      '**Suggested next step**  ' + nextStep,
      '',
      '**Source notes**  ' + notes.map((n) => n.id).join(', '),
      '',
    ]),
    '## Source notebook',
    '',
    ...researchNotes.map((n) => `${n.id}. [${n.theme}] ${n.text}`),
    '',
  ].join('\n');
}

export function sourceNotebook(id: PracticeId) {
  if (id === 'website')
    return [
      bakery.name,
      bakery.kind,
      '',
      ...bakery.menu.map((row) => row.join(' · ')),
      '',
      ...bakery.hours.map((row) => row.join(' · ')),
      '',
      bakery.ownerNote,
    ].join('\n');
  if (id === 'report')
    return researchNotes
      .map((n) => `[${n.id}] ${n.theme} · ${n.text}`)
      .join('\n');
  return listings
    .map((file) => `# ${file.filename}\n${file.source}`)
    .join('\n\n');
}

export function briefRoles(pair: EnrichedPairing, oversight: Oversight) {
  return [
    '- Planner · ' + pair.orchestrator.name,
    '- Helper · ' + pair.subAgent.name,
    '- Review setting · ' + OVERSIGHT[oversight].label,
    '',
    OVERSIGHT[oversight].instruction,
  ].join('\n');
}

export function handoffBrief(
  id: PracticeId,
  alternate: boolean,
  pair: EnrichedPairing,
  oversight: Oversight,
  assumptions: WorkloadAssumptions,
) {
  const task = PRACTICE_TASKS[id];
  return [
    '# ' + task.name,
    '',
    'Practice brief with fictional source material.',
    '',
    '## Goal',
    task.brief,
    '',
    briefRoles(pair, oversight),
    '',
    '## Editorial choice',
    task.question + ' ' + task.choices[Number(alternate)] + '.',
    '',
    '## Plan',
    ...task.plan.map((step, i) => `${i + 1}. ${step}`),
    '',
    '## Deliverable',
    task.file,
    '',
    '## Cost assumptions',
    formatAssumptionsSummary(assumptions) +
      ' · DeepSeek ' +
      assumptions.deepseekTier,
    `Paired ${formatUsdAudit(pair.economics.blendedCost)} / 1M tokens. Main alone ${formatUsdAudit(pair.economics.soloCost)} / 1M tokens. December 9, 2026 reference rates. Actual usage depends on the task.`,
    '',
    '## Sample inputs',
    sourceNotebook(id),
  ].join('\n');
}

export async function downloadSample(id: PracticeId, alternate: boolean) {
  let blob: Blob;
  if (id === 'cleanup') {
    const { zipSync, strToU8 } = await import('fflate');
    const files = Object.fromEntries(
      listings.map((f) => [
        f.filename,
        strToU8(formatListing(f.source, alternate)),
      ]),
    );
    blob = new Blob([new Uint8Array(zipSync(files))], {
      type: 'application/zip',
    });
  } else {
    blob =
      id === 'website'
        ? new Blob([bakeryPage(alternate)], { type: 'text/html;charset=utf-8' })
        : new Blob([reportMarkdown(alternate)], {
            type: 'text/markdown;charset=utf-8',
          });
  }
  downloadBlob(blob, PRACTICE_TASKS[id].file);
}
