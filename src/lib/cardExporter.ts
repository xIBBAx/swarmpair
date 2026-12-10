import { BRAND_PATHS, meterSvg, resolveSvgColors } from './artwork';
import { receipts } from '../data/community';
import { OVERSIGHT, type Oversight } from '../data/workbench';
import type { EnrichedPairing, ShareCardTheme, WorkloadAssumptions } from '../types/swarmpair';

export type CardMode = 'pair' | 'poll';
export interface CardSpec {
  pair: EnrichedPairing;
  shortlist: EnrichedPairing[];
  assumptions: WorkloadAssumptions;
  oversight: Oversight;
  theme: ShareCardTheme;
  mode: CardMode;
}
type Context = CanvasRenderingContext2D;
function palette(dark: boolean) {
  const css = getComputedStyle(document.documentElement);
  const get = (key: string) => css.getPropertyValue('--' + key).trim();
  return {
    bg: get(dark ? 'forest' : 'paper'),
    ink: get(dark ? 'forest-ink' : 'ink'),
    muted: get(dark ? 'forest-muted' : 'ink-secondary'),
    rule: get(dark ? 'forest-rule' : 'rule-strong'),
    surface: get(dark ? 'forest-surface' : 'paper-subtle'),
    green: get(dark ? 'saving-dark' : 'saving-light'),
  };
}
function fit(ctx: Context, text: string, width: number) {
  if (ctx.measureText(text).width <= width) return text;
  const letters = Array.from(text);
  let end = letters.length;
  while (end && ctx.measureText(letters.slice(0, end).join('') + '…').width > width) end--;
  return letters.slice(0, end).join('').trimEnd() + '…';
}
function wrap(ctx: Context, text: string, width: number, lines: number) {
  const words = text.trim().split(/\s+/);
  const result: string[] = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const word = words[i]!;
    const joined = line ? line + ' ' + word : word;
    if (line && ctx.measureText(joined).width > width) {
      result.push(fit(ctx, line, width));
      line = word;
      if (result.length === lines - 1) {
        line = words.slice(i).join(' ');
        break;
      }
    } else line = joined;
  }
  if (line && result.length < lines) result.push(fit(ctx, line, width));
  return result;
}
function arrow(ctx: Context, x: number, y: number, color: string, length = 20) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + length, y);
  ctx.moveTo(x + length - 6, y - 5);
  ctx.lineTo(x + length, y);
  ctx.lineTo(x + length - 6, y + 5);
  ctx.stroke();
}
function drawBrand(ctx: Context, p: ReturnType<typeof palette>) {
  ctx.save();
  ctx.translate(52, 28);
  ctx.scale(37 / 220, 37 / 220);
  BRAND_PATHS.forEach((d, i) => {
    ctx.fillStyle = i === 2 ? p.green : p.ink;
    ctx.fill(new Path2D(d));
  });
  ctx.restore();
  ctx.fillStyle = p.ink;
  ctx.font = '500 37px Newsreader';
  ctx.fillText('SwarmPair', 99, 57);
}
async function svgImage(svg: string) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function cardTitle({ pair, mode }: CardSpec) {
  return mode === 'poll'
    ? 'I run ' +
        pair.orchestrator.shortName +
        '. Which swarm would you use for research or bulk edits?'
    : pair.orchestrator.id === pair.subAgent.id
      ? pair.orchestrator.shortName + ' + parallel copies'
      : pair.orchestrator.shortName + ' → ' + pair.subAgent.shortName;
}
export function cardCaption(spec: CardSpec) {
  const { pair, oversight, mode } = spec;
  if (mode === 'poll')
    return [
      cardTitle(spec),
      'Which helper do you use, for which job, and in which tool?',
      ...pollChoices(spec).map((p) => p.subAgent.name + ' · ' + p.fit.specialty),
    ].join('\n');
  const source = pair.fit.receipts[0];
  return [
    cardTitle(spec),
    pair.fit.specialty + ' · ' + pair.fit.signal,
    pair.fit.why,
    pair.fit.scope + '.',
    OVERSIGHT[oversight].description,
    ...(spec.assumptions.orchestratorShare === 1
      ? ['Current workload is entirely assigned to the main model.']
      : spec.assumptions.orchestratorShare === 0
        ? ['Current workload is entirely assigned to the helper.']
        : []),
    source ? receipts[source][1] : '',
  ]
    .filter(Boolean)
    .join('\n');
}
function pollChoices(spec: CardSpec) {
  const choices = [spec.pair];
  for (const p of spec.shortlist) {
    if (!choices.some((other) => other.fit.specialty === p.fit.specialty)) choices.push(p);
    if (choices.length === 3) break;
  }
  return choices;
}
export async function renderShareCard(spec: CardSpec): Promise<Blob> {
  const { pair, assumptions: a, oversight, mode, theme } = spec;
  const { orchestrator: main, subAgent: helper, fit: swarm } = pair;
  await Promise.all([
    document.fonts.load('400 54px Newsreader'),
    document.fonts.load('550 22px Inter'),
    document.fonts.load('500 17px "JetBrains Mono"'),
  ]);
  await document.fonts.ready;
  const dark = theme === 'dark',
    p = palette(dark),
    share = Math.round(a.orchestratorShare * 100);
  const meter = await svgImage(
    resolveSvgColors(
      meterSvg(
        {
          main: main.shortName,
          helper: helper.shortName,
          share,
          oversight,
          custom: helper.isCustom,
        },
        dark,
      ),
    ).replace('width="294" height="79"', 'width="1176" height="316"'),
  );
  const canvas = document.createElement('canvas');
  canvas.width = 2400;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Canvas unavailable');
  ctx.scale(2, 2);
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, 1200, 675);
  function text(value: string, x: number, y: number, font: string, color = p.ink, max = 1100) {
    ctx!.font = font;
    ctx!.fillStyle = color;
    ctx!.fillText(fit(ctx!, value, max), x, y);
  }
  function rule(y: number, x = 52, end = 1148) {
    ctx!.fillStyle = p.rule;
    ctx!.fillRect(x, y, end - x, 1);
  }
  function para(
    value: string,
    x: number,
    y: number,
    width: number,
    font: string,
    leading: number,
    maxLines: number,
    color = p.ink,
  ) {
    ctx!.font = font;
    ctx!.fillStyle = color;
    wrap(ctx!, value, width, maxLines).forEach((v, i) => ctx!.fillText(v, x, y + i * leading));
  }
  drawBrand(ctx, p);
  ctx.textAlign = 'right';
  text(
    mode === 'poll' ? 'Ask Community Poll' : 'My Swarm Pair',
    1148,
    53,
    '500 15px "JetBrains Mono"',
    p.muted,
  );
  ctx.textAlign = 'left';
  rule(79);
  para(cardTitle(spec), 52, 145, 1096, '400 52px Newsreader', 49, 2);
  rule(213);
  ctx.fillStyle = p.surface;
  ctx.beginPath();
  ctx.roundRect(52, 233, 574, 194, 8);
  ctx.fill();
  ctx.drawImage(meter, 75, 253, 528, 142);
  text(share === 0 ? 'Main bypassed' : 'SP / MAIN', 82, 414, '500 14px "JetBrains Mono"', p.muted);
  ctx.textAlign = 'right';
  text(
    share === 100 ? 'Helper on standby' : 'SP / HELPER',
    596,
    414,
    '500 14px "JetBrains Mono"',
    p.muted,
  );
  ctx.textAlign = 'left';
  text(mode === 'poll' ? 'Current choice' : swarm.signal, 656, 259, '600 18px Inter', p.green);
  para(swarm.specialty, 656, 312, 492, '500 43px Newsreader', 42, 2);
  para(
    mode === 'pair'
      ? swarm.why
      : 'Tell me what you delegate, which model you use and how you check the result.',
    656,
    371,
    485,
    '400 19px Inter',
    23,
    3,
    p.muted,
  );
  rule(445);
  text(OVERSIGHT[oversight].label, 52, 480, '600 18px Inter');
  let x = 205;
  ctx.font = '500 17px Inter';
  const steps = OVERSIGHT[oversight].rule
    .split(' → ')
    .map((step) => (share === 100 && step === 'Workers run' ? 'Main AI works' : step));
  steps.forEach((step, index) => {
    text(step, x, 480, '500 17px Inter');
    x += ctx.measureText(step).width + 13;
    if (index < steps.length - 1) {
      arrow(ctx, x, 474, p.muted);
      x += 34;
    }
  });
  rule(502);
  if (mode === 'pair') {
    text('Best for', 52, 536, '550 16px Inter', p.green);
    text('Watch out for', 629, 536, '550 16px Inter', p.muted);
    para(swarm.best, 52, 567, 526, '400 24px Newsreader', 24, 3);
    para(swarm.caution, 629, 567, 515, '400 24px Newsreader', 24, 3);
  } else {
    text('Helper choices', 52, 536, '550 16px Inter', p.muted);
    const choices = pollChoices(spec);
    choices.forEach((item, i) => {
      const left = 52 + i * 368;
      text(item.subAgent.name, left, 572, '550 21px Inter', p.ink, 348);
      text(item.fit.specialty, left, 601, '400 16px "JetBrains Mono"', p.muted, 348);
    });
  }
  rule(626);
  text(
    mode === 'pair' ? swarm.scope : 'Community question · reply with your setup',
    52,
    655,
    '400 15px "JetBrains Mono"',
    p.muted,
  );
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error('PNG encoding failed'))),
      'image/png',
    ),
  );
}
