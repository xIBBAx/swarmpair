import { OVERSIGHT, type Oversight } from '../data/workbench';
import { fitFor, resolvePair, specialties, type Specialty } from '../data/pairings';
import { MODEL_BY_ID } from '../data/models';
import type { WorkloadAssumptions } from '../types/swarmpair';
import { DEFAULT_ASSUMPTIONS, WORKLOAD_PROFILES } from './economics';

export function readPairLink(search: string) {
  const params = new URLSearchParams(search);
  const pair = resolvePair(params.get('pair'));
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
    orchestratorShare: percent('main', 0, 100, DEFAULT_ASSUMPTIONS.orchestratorShare),
    deepseekTier: params.get('tier') === 'off-peak' ? 'off-peak' : 'peak',
  };
  const level = params.get('oversight');
  const oversight: Oversight =
    level && Object.hasOwn(OVERSIGHT, level) ? (level as Oversight) : 'balanced';
  const requested = params.get('job') as Specialty;
  const jobs = fitFor(MODEL_BY_ID[pair.orchestratorId]!, MODEL_BY_ID[pair.subAgentId]!).jobs;
  const job =
    specialties.includes(requested) && jobs.includes(requested) ? requested : 'All Specialties';
  return { pair, assumptions, oversight, job };
}

export function makePairLink(
  id: string,
  assumptions: WorkloadAssumptions,
  oversight: Oversight,
  job: Specialty,
) {
  if (!resolvePair(id)) return null;
  const url = new URL(window.location.pathname, window.location.origin);
  url.search = new URLSearchParams({
    pair: id,
    oversight,
    main: String(Math.round(assumptions.orchestratorShare * 100)),
    cache: String(Math.round(assumptions.cacheHitRate * 100)),
    profile: assumptions.profile,
    tier: assumptions.deepseekTier,
    ...(job === 'All Specialties' ? {} : { job }),
  }).toString();
  url.hash = 'workbench';
  return url.href;
}
