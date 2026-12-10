import type {
  CostDelta,
  SpeedLabel,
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
): { rates: PricingRates; usedOffPeak: boolean } {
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
): ModelCostBreakdown {
  const profile = WORKLOAD_PROFILES[assumptions.profile];
  const rIn = profile.inputShare;
  const rOut = profile.outputShare;
  const c = Math.min(0.95, Math.max(0, assumptions.cacheHitRate));

  const { rates, usedOffPeak } = resolveModelRates(model, assumptions.deepseekTier);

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
): PairingEconomics {
  const wO = Math.min(1, Math.max(0, assumptions.orchestratorShare));
  const wS = 1 - wO;

  const orchestratorBreakdown = calculateModelBreakdown(orchestrator, assumptions);
  const subAgentBreakdown = calculateModelBreakdown(subAgent, assumptions);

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
export function describeSpeed(rate?: number): SpeedLabel {
  if (rate == null) return 'Unlisted';
  if (rate >= 240) return 'Instant';
  if (rate >= 160) return 'Very fast';
  if (rate >= 100) return 'Fast';
  return 'Steady';
}
export function describeThinking(effort?: string) {
  if (!effort || /unlisted|unknown/i.test(effort)) return 'Unlisted';
  if (/max|high/i.test(effort)) return 'Deep thinking';
  if (/low|off|minimal/i.test(effort)) return 'Quick';
  return 'Balanced';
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

/**
 * Generates syntactically valid starter configs for OpenCode and Claude Code
 * matching the selected Main AI, Helper AI, and recommended thinking effort levels.
 */
export function buildPairingConfigs(
  orchestrator: ModelSpec,
  subAgent: ModelSpec,
  primaryRole: string,
  oversight: Oversight = 'balanced',
): PairingConfigs {
  const orchRef = `${orchestrator.openCodeProviderPrefix}/${orchestrator.apiModelId}`;
  const subRef = `${subAgent.openCodeProviderPrefix}/${subAgent.apiModelId}`;
  const workerSlug = subAgent.id.replace(/[^a-z0-9-]/gi, '-').toLowerCase();
  const planEffort = orchestrator.configEffortValue ?? 'medium';
  const workerEffort = subAgent.configEffortValue ?? 'medium';

  const openCodeObject = {
    $schema: 'https://opencode.ai/config.json',
    model: orchRef,
    default_agent: 'planner',
    agents: {
      planner: {
        mode: 'primary',
        model: orchRef,
        system: `Plan the task, delegate the agreed steps to @worker, and return the result for a human review. ${OVERSIGHT[oversight].description} Suggested planning effort: ${planEffort}.`,
        permissions: [
          { action: 'edit', resource: '*', effect: 'deny' },
          { action: 'shell', resource: '*', effect: 'ask' },
          { action: 'subagent', resource: '*', effect: 'deny' },
          {
            action: 'subagent',
            resource: 'worker',
            effect: oversight === 'light-touch' ? 'allow' : 'ask',
          },
        ],
        description: `Architecture, diff review, and task decomposition (${orchestrator.name} · ${orchestrator.recommendedEffort} effort)`,
      },
      worker: {
        mode: 'subagent',
        model: subRef,
        system: `Complete the assigned task and report checks and remaining uncertainties. Suggested effort: ${workerEffort}.`,
        description: `${primaryRole} (${subAgent.name} · ${subAgent.recommendedEffort} effort)`,
        permissions: [
          { action: 'subagent', resource: '*', effect: 'deny' },
          ...(oversight === 'hands-on'
            ? [
                { action: 'edit', resource: '*', effect: 'ask' },
                { action: 'shell', resource: '*', effect: 'ask' },
              ]
            : []),
        ],
        steps: 24,
      },
    },
  };

  const openCodeJson = JSON.stringify(openCodeObject, null, 2);

  const isNativeAnthropicSubAgent = subAgent.provider === 'Anthropic';
  const claudeCodeModelValue = isNativeAnthropicSubAgent
    ? subAgent.apiModelId
    : 'YOUR_ROUTER_WORKER_MODEL_ID';

  const routingComment = isNativeAnthropicSubAgent
    ? `# Native Anthropic worker for ${orchestrator.name} sessions (recommended effort: ${subAgent.recommendedEffort})`
    : `# Cross-provider worker (${subAgent.provider}): requires an Anthropic-compatible router/proxy (e.g., LiteLLM or OpenRouter) configured via ANTHROPIC_BASE_URL`;

  const claudeCodeAgentMd = `---
name: ${workerSlug}-worker
description: ${JSON.stringify(primaryRole.replace(/[.!?]+$/, '') + '. Accept scoped work from ' + orchestrator.name + '.')}
model: ${claudeCodeModelValue}
effort: ${workerEffort}
tools: Read, Edit, Write, Glob, Grep, Bash
---

${routingComment}

You are the scoped execution worker under ${orchestrator.name} (${orchestrator.recommendedEffort} effort).
Recommended worker thinking effort: ${subAgent.recommendedEffort}.

Human review: ${OVERSIGHT[oversight].description}

Operating rules:
1. Follow explicit file paths, interface contracts, and check targets handed down by ${orchestrator.shortName}.
2. Keep edits narrowly scoped; escalate architectural decisions back to ${orchestrator.shortName}.
3. Run the smallest targeted check before returning a concise diff summary.
`;

  return {
    openCodeJson,
    claudeCodeAgentMd,
  };
}
