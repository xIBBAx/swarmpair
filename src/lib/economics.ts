import type {
  CostDelta,
  DeepSeekTier,
  ModelCostBreakdown,
  ModelSpec,
  PairingConfigs,
  PairingEconomics,
  PricingRates,
  WorkloadAssumptions,
  WorkloadProfileId,
} from '../types/swarmpair';

import { OVERSIGHT, type Oversight } from '../data/workbench';

const readingMix = (input: number, output: number) => ({
  inputShare: input / (input + output),
  outputShare: output / (input + output),
  ratioLabel: input + ':' + output,
});
export const WORKLOAD_PROFILES: Record<WorkloadProfileId, ReturnType<typeof readingMix>> = {
  'heavy-read': readingMix(10, 1),
  balanced: readingMix(4, 1),
  'heavy-gen': readingMix(2, 1),
};

export const DEFAULT_ASSUMPTIONS: WorkloadAssumptions = {
  profile: 'balanced',
  cacheHitRate: 0.75,
  orchestratorShare: 0.2,
  deepseekTier: 'peak',
};

/**
 * Resolves standard vs off-peak rates for a given model.
 */
export function resolveModelRates(
  model: ModelSpec,
  deepseekTier: DeepSeekTier,
): { rates: PricingRates | null; usedOffPeak: boolean } {
  if (deepseekTier === 'off-peak' && model.offPeakRates) {
    return { rates: model.offPeakRates, usedOffPeak: true };
  }
  return { rates: model.rates, usedOffPeak: false };
}

/**
 * Computes effective cost per 1M workflow tokens for a single model:
 * effectiveCost(M) = r_in * ((1 - c) * M.inputPerM + c * M.cachedInputPerM) + r_out * M.outputPerM
 */
export function calculateModelBreakdown(
  model: ModelSpec,
  assumptions: WorkloadAssumptions,
): ModelCostBreakdown | null {
  const profile = WORKLOAD_PROFILES[assumptions.profile];
  const rIn = profile.inputShare;
  const rOut = profile.outputShare;
  const c = Math.min(0.95, Math.max(0, assumptions.cacheHitRate));

  const { rates, usedOffPeak } = resolveModelRates(model, assumptions.deepseekTier);

  if (!rates) return null;
  const uncachedInputPerM = rIn * (1 - c) * rates.inputPerM;
  const cachedInputPerM = rIn * c * rates.cachedInputPerM;
  const outputPerM = rOut * rates.outputPerM;
  const effectivePerM = uncachedInputPerM + cachedInputPerM + outputPerM;

  return {
    uncachedInputPerM,
    cachedInputPerM,
    outputPerM,
    effectivePerM,
    ratesUsed: rates,
    usedOffPeak,
  };
}

/**
 * Computes transparent blended stack economics against using the Main AI alone.
 */
export function calculatePairingEconomics(
  orchestrator: ModelSpec,
  subAgent: ModelSpec,
  assumptions: WorkloadAssumptions,
): PairingEconomics | null {
  const wO = Math.min(1, Math.max(0, assumptions.orchestratorShare));
  const wS = 1 - wO;

  const orchestratorBreakdown = calculateModelBreakdown(orchestrator, assumptions);
  const subAgentBreakdown = calculateModelBreakdown(subAgent, assumptions);

  if (!orchestratorBreakdown || !subAgentBreakdown) return null;
  const soloCost = orchestratorBreakdown.effectivePerM;
  const orchestratorContribution = wO * orchestratorBreakdown.effectivePerM;
  const subAgentContribution = wS * subAgentBreakdown.effectivePerM;
  const blendedCost = orchestratorContribution + subAgentContribution;

  return {
    orchestratorBreakdown,
    subAgentBreakdown,
    soloCost,
    orchestratorContribution,
    subAgentContribution,
    blendedCost,
    delta: getCostDelta(soloCost, blendedCost),
  };
}

export function getCostDelta(solo: number, paired: number): CostDelta {
  const difference = solo - paired;
  if (Math.abs(difference) <= Number.EPSILON * Math.max(1, solo, paired))
    return { direction: 'neutral', pct: 0, usdSaved: 0 };
  const pct = solo > 0 ? Math.abs((100 * difference) / solo) : Infinity;
  return difference > 0
    ? { direction: 'saving', pct, usdSaved: difference }
    : { direction: 'costlier', pct, usdExtra: -difference };
}
export function deltaLabel(delta: CostDelta) {
  const pct = !Number.isFinite(delta.pct)
    ? ''
    : delta.pct < 0.5 && delta.pct > 0
      ? '<1% '
      : Math.round(delta.pct) + '% ';
  switch (delta.direction) {
    case 'saving':
      return pct + 'less';
    case 'costlier':
      return pct + 'more';
    case 'neutral':
      return 'Same cost';
    default: {
      const exhaustive: never = delta;
      return exhaustive;
    }
  }
}
export function formatUsd(value: number) {
  return '$' + value.toFixed(value > 0 && value < 0.1 ? 3 : 2);
}
export const WORDS_PER_MILLION = 750000;
export const DOCUMENT_WORDS = 7500;
export function formatHumanTaskCost(rate: number, words = DOCUMENT_WORDS) {
  const cents = ((rate * words) / WORDS_PER_MILLION) * 100;
  if (cents === 0) return '0¢';
  if (cents < 0.1) return '<0.1¢';
  if (cents < 1) return '≈' + Number(cents.toFixed(1)) + '¢';
  if (cents < 100) return '≈' + Math.round(cents) + '¢';
  return '≈$' + (cents / 100).toFixed(2);
}

export function formatRateExact(rate: number): string {
  return (
    '$' +
    rate.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 6,
    })
  );
}

export function buildPairingConfigs(
  main: ModelSpec,
  helper: ModelSpec,
  role: string,
  oversight: Oversight,
): PairingConfigs {
  const ref = (m: ModelSpec) => m.openCodeProviderPrefix + '/' + m.apiModelId;
  const locals = [main, helper].filter((m) => m.local);
  const planner =
    'Delegate independent parts to parallel worker sessions. Give each a distinct scope and merge their findings. ' +
    OVERSIGHT[oversight].instruction;
  const worker =
    'Own one assigned scope. Return findings, changes and checks to the planner. ' + role;
  const openCodeJson = JSON.stringify(
    {
      $schema: 'https://opencode.ai/config.json',
      model: ref(main),
      default_agent: 'planner',
      ...(locals.length
        ? {
            providers: {
              lmstudio: {
                name: 'LM Studio',
                package: '@opencode/ai/providers/openai-compatible',
                settings: { baseURL: 'http://127.0.0.1:1234/v1' },
                models: Object.fromEntries(locals.map((m) => [m.apiModelId, { name: m.name }])),
              },
            },
          }
        : {}),
      agents: {
        planner: {
          mode: 'primary',
          model: ref(main),
          system: planner,
          permissions: [
            { action: 'edit', resource: '*', effect: 'deny' },
            { action: 'shell', resource: '*', effect: 'ask' },
            { action: 'subagent', resource: '*', effect: 'deny' },
            {
              action: 'subagent',
              resource: 'worker',
              effect: oversight === 'hands-on' ? 'ask' : 'allow',
            },
          ],
        },
        worker: {
          mode: 'subagent',
          model: ref(helper),
          description: role,
          system: worker,
          permissions: [
            { action: 'subagent', resource: '*', effect: 'deny' },
            ...(oversight === 'hands-on'
              ? [
                  { action: 'edit', resource: '*', effect: 'ask' },
                  { action: 'shell', resource: '*', effect: 'ask' },
                ]
              : []),
          ],
        },
      },
    },
    null,
    2,
  );
  const claudeCodeAgentMd = [
    '---',
    'name: worker',
    'description: ' + JSON.stringify(role),
    'model: ' + helper.apiModelId,
    '---',
    '',
    worker,
    '',
    OVERSIGHT[oversight].instruction,
  ].join('\n');
  return { openCodeJson, claudeCodeAgentMd };
}
