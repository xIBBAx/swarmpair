import { BRAND_PATHS, meterSvg, resolveSvgColors } from './artwork';
import { deltaLabel, WORKLOAD_PROFILES } from './economics';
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
const money = (n: number) => (n > 0 && n < 0.005 ? '<$0.01' : '$' + n.toFixed(2));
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
    red: get(dark ? 'costlier-dark' : 'costlier-light'),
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
  const { orchestrator: m, subAgent: h, economics: e } = pair;
  if (mode === 'poll') return 'Using ' + m.name + '? Which helper would you choose?';
  if (e.delta.direction === 'saving')
    return 'I pair ' + m.name + ' + ' + h.name + ' for ' + deltaLabel(e.delta) + '.';
  if (e.delta.direction === 'neutral') return m.name + ' + ' + h.name + ' at the same cost.';
  return m.name + ' + ' + h.name + ' costs ' + deltaLabel(e.delta) + ' at this split.';
}
export function cardCaption(spec: CardSpec) {
  const { pair, oversight, assumptions: a } = spec;
  const e = pair.economics;
  return [
    cardTitle(spec),
    pair.orchestrator.name + ' + ' + pair.subAgent.name,
    money(e.blendedCost) +
      ' paired / ' +
      money(e.soloCost) +
      ' main alone per 1M tokens (about 750,000 English words).',
    Math.round(a.orchestratorShare * 100) + '% main · ' + OVERSIGHT[oversight].description,
    pair.subAgent.isCustom
      ? 'Custom helper prices supplied locally. Main model at December 9, 2026 reference rates.'
      : 'December 9, 2026 reference rates.',
  ].join('\n');
}
export async function renderShareCard(spec: CardSpec): Promise<Blob> {
  const { pair, assumptions: a, oversight, mode, theme } = spec;
  const { orchestrator: main, subAgent: helper, economics: e, pairing: entry } = pair;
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
        { main: main.shortName, helper: helper.shortName, share, oversight, custom: helper.isCustom },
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
    helper.isCustom ? 'Custom helper rates · main at 9 Dec 2026' : 'Reference rates · 9 Dec 2026',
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
  text(share + '% main', 82, 414, '500 14px "JetBrains Mono"', p.muted);
  ctx.textAlign = 'right';
  text(100 - share + '% helper', 596, 414, '500 14px "JetBrains Mono"', p.muted);
  ctx.textAlign = 'left';
  text('Estimated pair cost', 675, 255, '550 20px Inter', p.muted);
  text(money(e.blendedCost), 671, 325, '500 72px Newsreader', p.ink, 477);
  text('per 750k English words  /  1M tokens', 675, 354, '400 16px "JetBrains Mono"', p.muted, 468);
  const semantic =
    e.delta.direction === 'costlier' ? p.red : e.delta.direction === 'saving' ? p.green : p.muted;
  text('Main alone  ' + money(e.soloCost), 675, 386, '500 19px Inter', p.muted);
  const detail =
    e.delta.direction === 'neutral'
      ? 'Same cost · 0% difference'
      : deltaLabel(e.delta) +
        ' cost · ' +
        money(e.delta.direction === 'saving' ? e.delta.usdSaved : e.delta.usdExtra) +
        (e.delta.direction === 'saving' ? ' saved' : ' extra');
  ctx.fillStyle = semantic;
  ctx.fillRect(675, 404, 5, 20);
  text(detail, 691, 421, '600 21px Inter', semantic, 456);
  rule(445);
  text(OVERSIGHT[oversight].label, 52, 480, '600 18px Inter');
  let x = 205;
  ctx.font = '500 17px Inter';
  const steps = OVERSIGHT[oversight].rule
    .split(' → ')
    .map((step) => (share === 100 && step === 'Helper builds' ? 'Main AI works' : step));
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
    const strength = entry.strengths[0] ?? entry.primaryRole;
    const caution =
      entry.cautions[0] ?? 'These are your supplied rates. Confirm provider access and actual usage.';
    text(entry.strengths.length ? 'Strength' : 'Assigned role', 52, 540, '550 16px Inter', p.green);
    text('Watch for', 629, 540, '550 16px Inter', p.muted);
    para(strength, 52, 573, 526, '400 24px Newsreader', 24, 2);
    para(caution, 629, 573, 515, '400 24px Newsreader', 24, 2);
  } else {
    text('Helper choices', 52, 536, '550 16px Inter', p.muted);
    const choices = [pair, ...spec.shortlist.filter((row) => row.pairing.id !== entry.id)].slice(0, 3);
    choices.forEach((item, i) => {
      const left = 52 + i * 368;
      text(item.subAgent.name, left, 572, '550 21px Inter', p.ink, 348);
      text(
        money(item.economics.blendedCost) + ' paired',
        left,
        601,
        '400 16px "JetBrains Mono"',
        p.muted,
        348,
      );
    });
  }
  rule(626);
  text(
    WORKLOAD_PROFILES[a.profile].ratioLabel +
      ' read/write · ' +
      Math.round(a.cacheHitRate * 100) +
      '% of input cached' +
      (helper.offPeakRates ? ' · ' + a.deepseekTier + ' rates' : ''),
    52,
    655,
    '400 15px "JetBrains Mono"',
    p.muted,
  );
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(Error('PNG encoding failed'))), 'image/png'),
  );
}
