import { MODEL_BY_ID } from '../data/models';
import { OVERSIGHT, type Oversight } from '../data/workbench';
import type { ModelSpec, PairingEntry } from '../types/swarmpair';

export const keys = {
  saves: 'swarmpair_voted_pairs_v4',
  review: 'swarmpair_review_preference_v1',
  custom: 'swarmpair_custom_helpers_v1',
  previous: 'swarmpair_local_pairings_v4',
} as const;
function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}
export function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function readReview(): Oversight | null {
  try {
    const value = localStorage.getItem(keys.review);
    if (value && Object.hasOwn(OVERSIGHT, value)) return value as Oversight;
  } catch {
    /* Session-only when storage is unavailable. */
  }
  return null;
}
export function writeReview(value: Oversight) {
  try {
    localStorage.setItem(keys.review, value);
  } catch {
    /* Session-only. */
  }
}
export function readSaves(fallback: Record<string, boolean> = {}): Record<string, boolean> {
  const value = read(keys.saves);
  return value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).filter(([, saved]) => saved === true))
    : fallback;
}
const record = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
function labels(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((v) =>
    typeof v === 'string' ? [v] : record(v) && typeof v.label === 'string' ? [v.label] : [],
  );
}
export function readCustom(fallback: PairingEntry[] = []): PairingEntry[] {
  const rows = read(keys.custom) ?? read(keys.previous);
  if (!Array.isArray(rows)) return fallback;
  return rows.flatMap((v: unknown) => {
    if (
      !record(v) ||
      typeof v.id !== 'string' ||
      typeof v.orchestratorId !== 'string' ||
      !MODEL_BY_ID[v.orchestratorId] ||
      typeof v.subAgentId !== 'string' ||
      typeof v.primaryRole !== 'string'
    )
      return [];
    let customSubAgent: ModelSpec | undefined;
    if (v.customSubAgent) {
      const m = v.customSubAgent;
      if (!record(m) || !record(m.rates) || typeof m.name !== 'string') return [];
      const rates = [m.rates.inputPerM, m.rates.outputPerM, m.rates.cachedInputPerM];
      if (!rates.every((r) => typeof r === 'number' && Number.isFinite(r) && r >= 0)) return [];
      customSubAgent = customModel(
        v.subAgentId,
        m.name,
        m.rates.inputPerM as number,
        m.rates.outputPerM as number,
        m.rates.cachedInputPerM as number,
      );
    } else if (!MODEL_BY_ID[v.subAgentId]) return [];
    return [
      {
        id: v.id,
        orchestratorId: v.orchestratorId,
        subAgentId: v.subAgentId,
        primaryRole: v.primaryRole,
        customSubAgent,
        harnesses: labels(v.harnesses),
        strengths: labels(v.strengths ?? v.underratedSkills),
        cautions: labels(v.cautions ?? v.overratedSkills),
        effortGuidance: typeof v.effortGuidance === 'string' ? v.effortGuidance : undefined,
      },
    ];
  });
}
export function customModel(
  id: string,
  name: string,
  read: number,
  write: number,
  cached: number,
): ModelSpec {
  return {
    id,
    name,
    shortName: name,
    provider: 'Custom',
    capability: 'subagent',
    apiModelId: 'YOUR_HELPER_MODEL_ID',
    openCodeProviderPrefix: 'YOUR_PROVIDER_ID',
    contextWindow: 'Unlisted',
    recommendedEffort: 'Unlisted',
    effortNote: 'Choose a supported thinking setting in your provider.',
    isCustom: true,
    rates: { inputPerM: read, cachedInputPerM: cached, outputPerM: write },
  };
}

export function clearLocalChoices() {
  try {
    for (const key of Object.values(keys)) localStorage.removeItem(key);
  } catch {
    /* Current session can still be cleared. */
  }
}
