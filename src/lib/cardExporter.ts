import type {
  EnrichedPairing,
  ModelSpec,
  ProviderName,
  ShareCardTheme,
  WorkloadAssumptions,
} from '../types/swarmpair';
import {
  PROVIDER_BRAND_COLORS,
  PROVIDER_FILL_RULES,
  PROVIDER_LOGO_PATHS,
} from '../components/ProviderLogo';
import { OVERSIGHT, type Oversight } from '../data/workbench';
import {
  costComparison,
  formatUsd,
  formatUsdAudit,
  WORKLOAD_PROFILES,
} from './economics';

export const CARD_LOGICAL_WIDTH = 1200;
export const CARD_LOGICAL_HEIGHT = 675;
export const CARD_EXPORT_SCALE = 2; // 2400 x 1350 Retina PNG

export interface ShareCardPayload {
  orchestrator: ModelSpec;
  soloCost: number;
  topPairings: EnrichedPairing[];
  assumptions: WorkloadAssumptions;
  theme: ShareCardTheme;
}

interface CardPalette {
  bg: string;
  surface: string;
  tileBg: string;
  tileBorder: string;
  subtle: string;
  border: string;
  dashedBorder: string;
  ink: string;
  inkSecondary: string;
  inkMuted: string;
  barTrack: string;
  barHatch: string;
  barOrch: string;
  botanical: string;
  sage: string;
  sageBorder: string;
  honey: string;
  clay: string;
}

const BUTTERMILK_LIGHT: CardPalette = {
  bg: '#FBF9F2',
  surface: '#FFFFFF',
  tileBg: '#F7F4EC',
  tileBorder: '#EAE4D6',
  subtle: '#F3EFE4',
  border: '#E8E3D5',
  dashedBorder: '#D4CEBF',
  ink: '#191816',
  inkSecondary: '#6A655C',
  inkMuted: '#8A8478',
  barTrack: '#EFF6F2',
  barHatch: 'rgba(21, 102, 73, 0.16)',
  barOrch: '#2C2A27',
  botanical: '#156649',
  sage: '#E6E9DC',
  sageBorder: '#D4EADF',
  honey: '#9A6112',
  clay: '#A8382E',
};

const EDITORIAL_INK_DARK: CardPalette = {
  bg: '#14291E',
  surface: '#203e2d',
  tileBg: '#284835',
  tileBorder: '#32302B',
  subtle: '#2B4D36',
  border: '#2E2C28',
  dashedBorder: '#46433D',
  ink: '#FBF9F2',
  inkSecondary: '#DBE4D8',
  inkMuted: '#B5C6AF',
  barTrack: '#18241F',
  barHatch: 'rgba(67, 179, 136, 0.22)',
  barOrch: '#D4CFC4',
  botanical: '#9AD7A8',
  sage: '#162B22',
  sageBorder: '#234638',
  honey: '#D99E49',
  clay: '#DF6D62',
};

export async function loadShareCardAssets(): Promise<HTMLImageElement> {
  const brand = new Image();
  brand.src = '/brand/swarmpair.png';
  await Promise.all([
    brand.decode(),
    document.fonts.load('400 34px "Newsreader"'),
    document.fonts.load('500 17px "Inter"'),
    document.fonts.load('400 11px "JetBrains Mono"'),
  ]);
  await document.fonts.ready;
  return brand;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawProviderMark(
  ctx: CanvasRenderingContext2D,
  provider: ProviderName,
  x: number,
  y: number,
  size: number,
  theme: ShareCardTheme,
): void {
  const pathStr = PROVIDER_LOGO_PATHS[provider] ?? PROVIDER_LOGO_PATHS.Custom;
  const brandColor =
    theme === 'dark'
      ? (PROVIDER_BRAND_COLORS[provider]?.dark ?? '#FBF9F2')
      : (PROVIDER_BRAND_COLORS[provider]?.light ?? '#191816');
  const fillRule = PROVIDER_FILL_RULES[provider] ?? 'nonzero';

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.fillStyle = brandColor;
  const path = new Path2D(pathStr);
  ctx.fill(path, fillRule);
  ctx.restore();
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) {
    return text;
  }
  const ellipsis = '…';
  let trimmed = text;
  while (
    trimmed.length > 0 &&
    ctx.measureText(trimmed + ellipsis).width > maxWidth
  ) {
    trimmed = trimmed.slice(0, -1);
  }
  return trimmed.trimEnd() + ellipsis;
}

/**
 * Deterministic Canvas 2D renderer for the 1200x675 (2400x1350 Retina) SwarmPair
 * editorial share card with all official provider logos, recommended effort levels,
 * and 45-degree hatched proportional savings bars.
 */
export function renderShareCardToCanvas(
  canvas: HTMLCanvasElement,
  payload: ShareCardPayload,
  brand: HTMLImageElement,
  scale = CARD_EXPORT_SCALE,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = CARD_LOGICAL_WIDTH;
  const height = CARD_LOGICAL_HEIGHT;
  canvas.width = width * scale;
  canvas.height = height * scale;

  ctx.save();
  ctx.scale(scale, scale);

  const isDark = payload.theme === 'dark';
  const p = isDark ? EDITORIAL_INK_DARK : BUTTERMILK_LIGHT;

  const padX = 52;
  const contentW = width - padX * 2;

  // 1. Clean buttermilk (or editorial ink) canvas with whisper daylight top wash on light
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, width, height);

  if (!isDark) {
    const wash = ctx.createRadialGradient(width / 2, 0, 20, width / 2, 0, 620);
    wash.addColorStop(0, 'rgba(255, 255, 255, 0.7)');
    wash.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, 340);
  }

  ctx.strokeStyle = p.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, width - 1, height - 1);

  const topY = 42;
  if (isDark) {
    drawRoundedRect(ctx, padX - 5, topY - 15, 128, 30, 4);
    ctx.fillStyle = '#f6f7f0';
    ctx.fill();
  }
  ctx.drawImage(brand, padX, topY - 11.5, 117, 23);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '400 11px "JetBrains Mono", monospace';
  ctx.fillStyle = p.inkMuted;
  ctx.fillText('DEC 2026', padX + 136, topY);

  // Active Main AI compact identity on right
  const mainTag = `Main AI · ${payload.orchestrator.name} (${payload.orchestrator.recommendedEffort})`;
  ctx.font = '500 12px "Inter", sans-serif';
  const mainTextW = ctx.measureText(mainTag).width;
  const logoSize = 15;
  const rightLogoX = width - padX - mainTextW - logoSize - 8;

  drawProviderMark(
    ctx,
    payload.orchestrator.provider,
    rightLogoX,
    topY - logoSize / 2,
    logoSize,
    payload.theme,
  );
  ctx.fillStyle = p.inkSecondary;
  ctx.textAlign = 'right';
  ctx.fillText(mainTag, width - padX, topY + 0.5);

  ctx.strokeStyle = p.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, 66.5);
  ctx.lineTo(width - padX, 66.5);
  ctx.stroke();

  // 3. Universal Editorial Serif Headline
  const headline = `Helper options for ${payload.orchestrator.name}`;
  ctx.font = '550 36px "Inter", sans-serif';
  ctx.fillStyle = p.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(truncateText(ctx, headline, contentW), padX, 84);

  // Plain-English Sub-strip
  const orchPct = Math.round(payload.assumptions.orchestratorShare * 100);
  const subPct = 100 - orchPct;
  const caption = `${orchPct}% main AI + ${subPct}% helper AI   ·   Main AI alone ${formatUsd(payload.soloCost)} per million tokens (≈ 750,000 words)`;

  ctx.font = '400 12px "JetBrains Mono", monospace';
  ctx.fillStyle = p.inkMuted;
  ctx.textBaseline = 'top';
  ctx.fillText(caption, padX, 132);

  // 4. Top 3 Helper AI Cards (framed official logos + effort + hatched cost bars + honey/clay dots)
  const rows = payload.topPairings.slice(0, 3);
  const rowStartY = 166;
  const rowH = 108;
  const rowGap = 12;

  rows.forEach((item, index) => {
    const ry = rowStartY + index * (rowH + rowGap);
    const helperEffort =
      item.pairing.recommendedHelperEffort ?? item.subAgent.recommendedEffort;

    ctx.save();
    if (!isDark) {
      ctx.shadowColor = 'rgba(25, 24, 22, 0.045)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 3;
    }
    drawRoundedRect(ctx, padX, ry, contentW, rowH, 11);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.restore();

    drawRoundedRect(ctx, padX, ry, contentW, rowH, 11);
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Framed 34x34 Provider Icon Tile
    const tileX = padX + 20;
    const tileY = ry + 18;
    const tileSize = 34;
    drawRoundedRect(ctx, tileX, tileY, tileSize, tileSize, 8);
    ctx.fillStyle = p.tileBg;
    ctx.fill();
    ctx.strokeStyle = p.tileBorder;
    ctx.lineWidth = 1;
    ctx.stroke();

    const markSize = item.subAgent.provider === 'Xiaomi' ? 20 : 18;
    const markOffset = (tileSize - markSize) / 2;
    drawProviderMark(
      ctx,
      item.subAgent.provider,
      tileX + markOffset,
      tileY + markOffset,
      markSize,
      payload.theme,
    );

    // Left column: Helper AI Name + Effort + Plain-English Role + Hatched Proportional Cost Bar
    const leftX = tileX + tileSize + 14;
    const leftMaxW = 344;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '500 16.5px "Inter", sans-serif';
    ctx.fillStyle = p.ink;
    const nameText = truncateText(ctx, item.subAgent.name, 228);
    ctx.fillText(nameText, leftX, ry + 16);

    const nameW = ctx.measureText(nameText).width;
    ctx.font = '400 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = p.inkMuted;
    ctx.fillText(
      truncateText(
        ctx,
        `· Run at ${helperEffort}`,
        Math.max(60, leftMaxW - nameW - 8),
      ),
      leftX + nameW + 7,
      ry + 20,
    );

    ctx.font = '400 12px "Inter", sans-serif';
    ctx.fillStyle = p.inkSecondary;
    ctx.fillText(
      truncateText(ctx, item.pairing.primaryRole, leftMaxW),
      leftX,
      ry + 40,
    );

    // 6px Proportional Cost Bar with 45-degree Diagonal Hatch in the Saved Zone
    const barX = leftX;
    const barY = ry + 67;
    const barW = 294;
    const barH = 6;
    const maxScale = Math.max(
      item.economics.soloCost,
      item.economics.blendedCost,
      0.001,
    );
    const orchW = Math.max(
      4,
      (item.economics.orchestratorContribution / maxScale) * barW,
    );
    const subW = Math.max(
      4,
      (item.economics.subAgentContribution / maxScale) * barW,
    );

    ctx.save();
    drawRoundedRect(ctx, barX, barY, barW, barH, 3);
    ctx.fillStyle = p.barTrack;
    ctx.fill();
    ctx.clip();

    // Diagonal botanical hatching across saved track
    ctx.strokeStyle = p.barHatch;
    ctx.lineWidth = 1.4;
    for (let hx = barX - barH; hx < barX + barW + barH; hx += 6) {
      ctx.beginPath();
      ctx.moveTo(hx, barY + barH);
      ctx.lineTo(hx + barH, barY);
      ctx.stroke();
    }

    // Main AI slice
    ctx.fillStyle = p.barOrch;
    ctx.fillRect(barX, barY, Math.min(barW, orchW), barH);

    // Helper AI slice
    ctx.fillStyle = item.economics.savingsPct >= 0 ? p.botanical : p.clay;
    ctx.fillRect(
      barX + orchW + 1.5,
      barY,
      Math.max(2, Math.min(barW - orchW - 1.5, subW)),
      barH,
    );
    ctx.restore();

    ctx.font = '400 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = p.inkMuted;
    ctx.fillText(
      `${formatUsd(item.economics.blendedCost)}/1M paired  vs  ${formatUsd(item.economics.soloCost)}/1M alone`,
      barX,
      barY + 12,
    );

    // Vertical divider
    const dividerX = padX + 424.5;
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(dividerX, ry + 18);
    ctx.lineTo(dividerX, ry + rowH - 18);
    ctx.stroke();

    // Middle column: Underrated & Overrated lines
    const dotX = padX + 448;
    const labelX = dotX + 12;
    const skillTextX = labelX + 92;
    const skillMaxW = 406;

    const uY = ry + 36;
    ctx.fillStyle = p.honey;
    ctx.beginPath();
    ctx.arc(dotX, uY, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = p.honey;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('STRENGTH', labelX, uY + 0.5);

    ctx.font = '400 13px "Inter", sans-serif';
    ctx.fillStyle = p.ink;
    ctx.fillText(
      truncateText(ctx, item.topUnderrated.label, skillMaxW),
      skillTextX,
      uY + 0.5,
    );

    const oY = ry + 72;
    ctx.fillStyle = p.clay;
    ctx.beginPath();
    ctx.arc(dotX, oY, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = p.clay;
    ctx.fillText('WATCH FOR', labelX, oY + 0.5);

    ctx.font = '400 13px "Inter", sans-serif';
    ctx.fillStyle = p.inkSecondary;
    ctx.fillText(
      truncateText(ctx, item.topOverrated.label, skillMaxW),
      skillTextX,
      oY + 0.5,
    );

    // Right column: Two-line Savings Pill + Blended Price
    const isCheaper = item.economics.savingsPct >= 0;
    const roundedPct = Math.round(Math.abs(item.economics.savingsPct));
    const pillLabel = isCheaper ? `-${roundedPct}%` : `+${roundedPct}%`;

    const pillW = 86;
    const pillH = 30;
    const pillX = width - padX - 20 - pillW;
    const pillY = ry + 26;

    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 15);
    ctx.fillStyle = isCheaper ? p.sage : p.subtle;
    ctx.fill();
    ctx.strokeStyle = isCheaper ? p.sageBorder : p.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '500 14.5px "JetBrains Mono", monospace';
    ctx.fillStyle = isCheaper ? p.botanical : p.clay;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pillLabel, pillX + pillW / 2, pillY + pillH / 2 + 0.5);

    ctx.font = '400 11px "JetBrains Mono", monospace';
    ctx.fillStyle = p.inkMuted;
    ctx.fillText(
      `${formatUsd(item.economics.blendedCost)} / 1M`,
      pillX + pillW / 2,
      pillY + pillH + 16,
    );
  });

  const noteY = rowStartY + 3 * (rowH + rowGap) + 2;
  drawRoundedRect(ctx, padX, noteY, contentW, 72, 11);
  ctx.fillStyle = p.subtle;
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = p.ink;
  ctx.font = '600 16px "Inter", sans-serif';
  ctx.fillText('Workload assumptions', padX + 22, noteY + 23);
  const cachePct = Math.round(payload.assumptions.cacheHitRate * 100);
  const profile = WORKLOAD_PROFILES[payload.assumptions.profile];
  ctx.font = '400 13px "Inter", sans-serif';
  ctx.fillStyle = p.inkSecondary;
  ctx.fillText(
    `${profile.label} · ${cachePct}% cached input · DeepSeek ${payload.assumptions.deepseekTier} rates`,
    padX + 22,
    noteY + 47,
  );

  // 6. Quiet Magazine Footer
  const footerRuleY = 620.5;
  ctx.strokeStyle = p.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, footerRuleY);
  ctx.lineTo(width - padX, footerRuleY);
  ctx.stroke();

  const footerTextY = 646;
  ctx.font = '400 11px "JetBrains Mono", monospace';
  ctx.fillStyle = p.inkMuted;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    'December 2026 API rates  ·  Estimated USD per million tokens',
    padX,
    footerTextY,
  );

  ctx.font = '400 15px "Newsreader", Georgia, serif';
  ctx.fillStyle = p.inkSecondary;
  ctx.textAlign = 'right';
  ctx.fillText('swarmpair · ibrahimsultan.com', width - padX, footerTextY);

  ctx.restore();
}

export type CardMode = 'pair' | 'poll';

export function shareHeadline(item: EnrichedPairing, mode: CardMode) {
  if (mode === 'poll')
    return `Using ${item.orchestrator.name}? Which fast helper do you pair with it?`;
  return `I pair ${item.orchestrator.name} + ${item.subAgent.name} — ${costComparison(item.economics.savingsPct).toLowerCase()}.`;
}

export async function loadConsoleArt(svg: SVGSVGElement) {
  const blob = new Blob([new XMLSerializer().serializeToString(svg)], {
    type: 'image/svg+xml;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const joined = line ? line + ' ' + word : word;
    if (line && ctx.measureText(joined).width > width) {
      lines.push(line);
      line = word;
    } else line = joined;
  }
  if (line) lines.push(line);
  return lines;
}

export function renderSelectedCard(
  canvas: HTMLCanvasElement,
  item: EnrichedPairing,
  assumptions: WorkloadAssumptions,
  theme: ShareCardTheme,
  brand: HTMLImageElement,
  art: HTMLImageElement,
  mode: CardMode,
  oversight: Oversight,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable');
  const { economics } = item;
  canvas.width = CARD_LOGICAL_WIDTH * CARD_EXPORT_SCALE;
  canvas.height = CARD_LOGICAL_HEIGHT * CARD_EXPORT_SCALE;
  ctx.scale(CARD_EXPORT_SCALE, CARD_EXPORT_SCALE);
  ctx.textBaseline = 'top';
  const dark = theme === 'dark';
  const p = dark ? EDITORIAL_INK_DARK : BUTTERMILK_LIGHT;
  const lineColor = dark ? '#536958' : '#d1cbbe';
  const mono = '400 15px "JetBrains Mono", monospace';

  function line(
    text: string,
    x: number,
    y: number,
    font: string,
    color: string,
    width = 1100,
  ) {
    ctx!.font = font;
    ctx!.fillStyle = color;
    ctx!.fillText(truncateText(ctx!, text, width), x, y);
  }
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, CARD_LOGICAL_WIDTH, CARD_LOGICAL_HEIGHT);
  if (dark) {
    ctx.fillStyle = '#fbf9f2';
    drawRoundedRect(ctx, 44, 21, 167, 37, 4);
    ctx.fill();
  }
  ctx.drawImage(brand, 50, 25, 153, 30);
  ctx.textAlign = 'right';
  line('Text cost estimate  /  09 DEC 2026', 1150, 33, mono, p.inkSecondary);
  ctx.textAlign = 'left';
  ctx.fillStyle = lineColor;
  ctx.fillRect(50, 72, 1100, 1);

  const headline = shareHeadline(item, mode);
  let size = 59;
  let lines: string[];
  do {
    ctx.font = `450 ${size}px Newsreader, Georgia, serif`;
    lines = wrapLines(ctx, headline, 1096);
    if (lines.length <= 2) break;
    size -= 2;
  } while (size > 27);
  ctx.fillStyle = p.ink;
  lines
    .slice(0, 2)
    .forEach((text, i) =>
      ctx.fillText(truncateText(ctx, text, 1096), 49, 93 + i * size * 0.94),
    );
  const mainShare = Math.round(assumptions.orchestratorShare * 100);

  ctx.fillStyle = dark ? '#203e2d' : '#e8eddf';
  drawRoundedRect(ctx, 50, 223, 635, 245, 7);
  ctx.fill();
  line(
    `${mainShare}% MAIN  /  ${100 - mainShare}% HELPER`,
    72,
    238,
    mono,
    p.inkSecondary,
  );
  ctx.drawImage(art, 74, 266, 586, 183);
  const x = 715;
  line(
    mode === 'poll' ? 'MY PICK' : 'ESTIMATED PAIR',
    x,
    227,
    mono,
    p.inkSecondary,
  );
  line(item.subAgent.name, x, 254, '550 25px Inter, sans-serif', p.ink, 430);
  line(
    formatUsdAudit(economics.blendedCost),
    x,
    296,
    '500 54px Inter, sans-serif',
    p.ink,
    432,
  );
  line('/ 1M tokens  ≈  750,000 words', x + 2, 362, mono, p.inkSecondary);
  line(
    'Main alone  ' + formatUsdAudit(economics.soloCost),
    x + 2,
    397,
    '450 20px Inter, sans-serif',
    p.ink,
  );
  const delta = economics.savingsUsd < 0 ? ' more' : ' saved';
  line(
    `${formatUsdAudit(Math.abs(economics.savingsUsd))}${delta} · ${costComparison(economics.savingsPct, 2)}`,
    x + 2,
    428,
    '550 19px Inter, sans-serif',
    p.botanical,
    428,
  );

  line(
    OVERSIGHT[oversight].label + '  /  ' + OVERSIGHT[oversight].rule,
    51,
    488,
    '500 21px Inter, sans-serif',
    p.ink,
  );
  ctx.fillStyle = lineColor;
  ctx.fillRect(50, 529, 1100, 1);
  for (const [tx, title, note] of [
    [50, 'STRENGTH', item.topUnderrated.label],
    [620, 'WATCH FOR', item.topOverrated.label],
  ] as const) {
    line(title, tx, 545, mono, p.inkSecondary);
    ctx.font = '450 20px Inter, sans-serif';
    const lines = wrapLines(ctx, note, 515);
    lines
      .slice(0, 2)
      .forEach((part, i) =>
        line(
          i === 1 && lines.length > 2 ? part + '…' : part,
          tx,
          569 + i * 24,
          '450 20px Inter, sans-serif',
          p.ink,
          515,
        ),
      );
  }
  ctx.fillStyle = lineColor;
  ctx.fillRect(50, 633, 1100, 1);
  const tier = item.subAgent.offPeakRates
    ? '  ·  DeepSeek ' + assumptions.deepseekTier
    : '';
  line(
    `${WORKLOAD_PROFILES[assumptions.profile].shortLabel} read/write  ·  ${Math.round(assumptions.cacheHitRate * 100)}% cached input${tier}`,
    50,
    647,
    '400 13px "JetBrains Mono", monospace',
    p.inkSecondary,
  );
  ctx.textAlign = 'right';
  line(
    'SwarmPair',
    1150,
    646,
    '500 16px Newsreader, Georgia, serif',
    p.inkSecondary,
  );
}

export async function downloadShareCardPng(
  canvas: HTMLCanvasElement,
  filename: string,
) {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png'),
  );
  if (!blob) throw new Error('PNG encoding failed');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildSuggestedSocialText(
  items: EnrichedPairing[],
  assumptions: WorkloadAssumptions,
) {
  if (!items.length) return '';
  const solo = items[0];
  const main = Math.round(assumptions.orchestratorShare * 100);
  return [
    `SwarmPair estimate · ${solo.orchestrator.name} as the main AI`,
    ...items.map(
      (item) =>
        `${item.subAgent.name} · ${formatUsd(item.economics.blendedCost)} per million tokens paired · ${item.pairing.recommendedHelperEffort ?? item.subAgent.recommendedEffort} helper effort`,
    ),
    `Main AI alone: ${formatUsd(solo.economics.soloCost)} per million tokens (about 750,000 English words).`,
    `Token split: ${main}% main / ${100 - main}% helper. ${WORKLOAD_PROFILES[assumptions.profile].ratioLabel}, ${Math.round(assumptions.cacheHitRate * 100)}% cached input.`,
    ...(items.some((item) => item.subAgent.offPeakRates)
      ? [`DeepSeek ${assumptions.deepseekTier} rates.`]
      : []),
    'December 2026 reference prices in USD.',
  ].join('\n');
}
