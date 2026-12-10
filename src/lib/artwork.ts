import { OVERSIGHT, type Oversight } from '../data/workbench';

// The three interlocking faces of the original SwarmPair mark, in its native proportions.
export const BRAND_PATHS = [
  'M164 18C128-9 88-4 67 24C47 51 45 84 67 110L103 147L137 113L107 81C92 66 99 52 111 50C117 49 123 51 127 56Z',
  'M20 60L56 98C46 117 51 143 73 156C98 172 131 160 137 124L178 165C157 204 118 221 82 212C17 200-19 129 20 60Z',
  'M119 69C146 48 178 53 198 77C218 100 227 132 206 165Z',
];
export function coilPath(x1: number, x2: number, y: number, loops: number, radius: number) {
  const step = (x2 - x1) / loops;
  let path = 'M' + x1 + ' ' + y;
  for (let i = 0; i < loops; i++) {
    const x = x1 + i * step;
    path +=
      ' C' +
      (x + step * 1.45) +
      ' ' +
      (y - radius) +
      ' ' +
      (x - step * 0.45) +
      ' ' +
      (y + radius) +
      ' ' +
      (x + step) +
      ' ' +
      y;
  }
  return path;
}
function escapeText(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
export interface MeterState {
  main: string;
  helper: string;
  share: number;
  oversight: Oversight;
  receipt?: boolean;
  custom?: boolean;
}
function machine(x: number, main: boolean, active: boolean, receipt: boolean, workload: number) {
  const name = main ? 'main' : 'helper';
  const material = main ? 'cream' : 'mint';
  const status = active ? 'ACTIVE' : main ? 'BYPASSED' : 'STANDBY';
  const detail = main
    ? '<path d="M37 17V6" stroke="var(--chassis-edge)" stroke-width="2"/><circle cx="37" cy="5" r="3" fill="var(--accent-mint)"/>'
    : '<g transform="rotate(' +
      workload * 2 +
      ' 61 47)"><circle cx="61" cy="47" r="4" fill="var(--dial)"/><path d="M61 47v-3" stroke="var(--glass)" stroke-width="1.4"/></g>';
  const screen =
    receipt && active
      ? 'm25 35 4 4 8-9'
      : main
        ? 'M23 31v3m12-3v3m-11 3 4 2 5-2'
        : 'm20 29 6 5-6 5m10 0h8';
  return (
    '<g data-role="' +
    name +
    '" data-state="' +
    status +
    '" transform="translate(' +
    x +
    ' 0)" opacity="' +
    (active ? 1 : 0.45) +
    '">' +
    (main ? detail : '') +
    '<rect x="5" y="17" width="70" height="43" rx="9" fill="var(--chassis-' +
    material +
    ')" stroke="var(--chassis-edge)"/>' +
    '<rect x="11" y="23" width="43" height="26" rx="5" fill="var(--glass)"/><path d="' +
    screen +
    '" stroke="var(--phosphor)" fill="none" stroke-width="2"/>' +
    '<path d="M14 55h37" stroke="var(--chassis-edge)" stroke-width="2"/><path d="M14 55h' +
    (37 * workload) / 100 +
    '" stroke="var(--glass)" stroke-width="2"/>' +
    (main
      ? '<path d="M61 29h6m-6 4h6m-6 4h6" stroke="var(--chassis-edge)" stroke-width="2"/>'
      : detail) +
    '<path d="M14 61h12m30 0h12" stroke="var(--chassis-edge)" stroke-width="3"/></g>'
  );
}
// Both the live meter and the exported card render this same vector drawing.
export function meterSvg(state: MeterState, dark = false) {
  const { main, helper, share, oversight, receipt = false } = state;
  const fg = dark ? 'var(--forest-muted)' : 'var(--ink-secondary)';
  const caption = (label: string) =>
    escapeText(label.length > 15 ? label.slice(0, 14) + '…' : label);
  const left = share === 0 ? 'BYPASSED' : main;
  const right = share === 100 ? 'STANDBY' : state.custom ? 'CUSTOM HELPER' : helper;
  const dots = Array.from(
    { length: OVERSIGHT[oversight].checkpoints },
    (_, i) =>
      '<circle cx="' +
      (147 + (i - (OVERSIGHT[oversight].checkpoints - 1) / 2) * 7) +
      '" cy="45" r="2.1" fill="var(--checkpoint-ink)"/>',
  ).join('');
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 294 79" width="294" height="79" aria-hidden="true">' +
    '<path d="' +
    coilPath(74, 220, 39, 18, 13) +
    '" fill="none" stroke="' +
    (dark ? 'var(--pulse)' : 'var(--wire)') +
    '" stroke-width="2.3"/>' +
    (share > 0 && share < 100
      ? '<path class="meter-signal" style="animation-duration:' +
        2300 +
        share * 5 +
        'ms" d="M76 39h141" fill="none" stroke="var(--phosphor)" stroke-width="2" stroke-dasharray="4 140"/>'
      : '') +
    machine(0, true, share > 0, receipt, share) +
    machine(215, false, share < 100, receipt, 100 - share) +
    (share < 100
      ? '<rect x="268" y="8" width="20" height="12" rx="4" fill="var(--chassis-mint)"/><text x="278" y="17" text-anchor="middle" font-family="monospace" font-size="9" fill="var(--glass)">×3</text>'
      : '') +
    '<rect x="126" y="23" width="42" height="29" rx="6" fill="var(--checkpoint-bg)" stroke="var(--checkpoint-border)"/>' +
    '<text x="147" y="36" text-anchor="middle" font-family="monospace" font-size="9" font-weight="bold" fill="var(--checkpoint-ink)">YOU</text>' +
    dots +
    '<g fill="' +
    fg +
    '" font-family="monospace" font-size="8.5" text-anchor="middle"><text x="40" y="75">' +
    caption(left) +
    '</text><text x="254" y="75">' +
    caption(right) +
    '</text></g></svg>'
  );
}
export function resolveSvgColors(svg: string) {
  const css = getComputedStyle(document.documentElement);
  return svg.replace(/var\((--[\w-]+)\)/g, (_, name: string) => css.getPropertyValue(name).trim());
}
