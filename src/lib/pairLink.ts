import { OVERSIGHT, type Oversight } from '../data/workbench';
import { SEEDED_PAIRINGS } from '../data/pairings';
import type { WorkloadAssumptions } from '../types/swarmpair';
import { DEFAULT_ASSUMPTIONS, WORKLOAD_PROFILES } from './economics';

export function readPairLink(search: string) {
  const params = new URLSearchParams(search);
  const pair = SEEDED_PAIRINGS.find((p) => p.id === params.get('pair'));
  if (!pair) return null;
  const percent = (key: string, min: number, max: number, fallback: number) => {
    const value = params.get(key);
    if (!value || !/^\d{1,3}$/.test(value)) return fallback;
    const n = Number(value);
    return n >= min && n <= max ? n / 100 : fallback;
  };
  const profile = params.get('profile');
  const assumptions: WorkloadAssumptions = {
    profile:
      profile && Object.hasOwn(WORKLOAD_PROFILES, profile)
        ? (profile as WorkloadAssumptions['profile'])
        : DEFAULT_ASSUMPTIONS.profile,
    cacheHitRate: percent('cache', 0, 95, DEFAULT_ASSUMPTIONS.cacheHitRate),
    orchestratorShare: percent(
      'main',
      0,
      100,
      DEFAULT_ASSUMPTIONS.orchestratorShare,
    ),
    deepseekTier: params.get('tier') === 'off-peak' ? 'off-peak' : 'peak',
  };
  const level = params.get('oversight');
  const oversight: Oversight =
    level && Object.hasOwn(OVERSIGHT, level)
      ? (level as Oversight)
      : 'balanced';
  return { pair, assumptions, oversight };
}

export function makePairLink(
  id: string,
  assumptions: WorkloadAssumptions,
  oversight: Oversight,
) {
  if (!SEEDED_PAIRINGS.some((pair) => pair.id === id)) return null;
  const url = new URL(window.location.pathname, window.location.origin);
  url.search = new URLSearchParams({
    pair: id,
    oversight,
    main: String(Math.round(assumptions.orchestratorShare * 100)),
    cache: String(Math.round(assumptions.cacheHitRate * 100)),
    profile: assumptions.profile,
    tier: assumptions.deepseekTier,
  }).toString();
  url.hash = 'workbench';
  return url.href;
}
