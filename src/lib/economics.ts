import type {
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

export interface WorkloadProfileSpec {
  id: WorkloadProfileId;
  label: string;
  shortLabel: string;
  ratioLabel: string;
  description: string;
  inputShare: number;
  outputShare: number;
}

export const WORKLOAD_PROFILES: Record<WorkloadProfileId, WorkloadProfileSpec> =
  {
    'heavy-read': {
      id: 'heavy-read',
      label: '10:1 Read',
      shortLabel: '10:1',
      ratioLabel: '10:1 in:out',
      description:
        'Long projects with heavy reading, file lookup, and repeated context checks',
      inputShare: 10 / 11,
      outputShare: 1 / 11,
    },
    balanced: {
      id: 'balanced',
      label: '4:1 Balanced',
      shortLabel: '4:1',
      ratioLabel: '4:1 in:out',
      description:
        'Everyday mix of reading existing context and writing targeted updates',
      inputShare: 0.8,
      outputShare: 0.2,
    },
    'heavy-gen': {
      id: 'heavy-gen',
      label: '2:1 Write',
      shortLabel: '2:1',
      ratioLabel: '2:1 in:out',
      description:
        'Heavy drafting, multi-file creation, and large-scale rewrites',
      inputShare: 2 / 3,
      outputShare: 1 / 3,
    },
  };

export const WORKLOAD_PROFILE_LIST: WorkloadProfileSpec[] = [
  WORKLOAD_PROFILES['heavy-read'],
  WORKLOAD_PROFILES.balanced,
  WORKLOAD_PROFILES['heavy-gen'],
];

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

  const { rates, usedOffPeak } = resolveModelRates(
    model,
    assumptions.deepseekTier,
  );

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
  const wO = Math.min(0.5, Math.max(0.05, assumptions.orchestratorShare));
  const wS = 1 - wO;

  const orchestratorBreakdown = calculateModelBreakdown(
    orchestrator,
    assumptions,
  );
  const subAgentBreakdown = calculateModelBreakdown(subAgent, assumptions);

  const soloCost = orchestratorBreakdown.effectivePerM;
  const orchestratorContribution = wO * orchestratorBreakdown.effectivePerM;
  const subAgentContribution = wS * subAgentBreakdown.effectivePerM;
  const blendedCost = orchestratorContribution + subAgentContribution;

  const savingsUsd = soloCost - blendedCost;
  const savingsPct = soloCost > 0 ? (savingsUsd / soloCost) * 100 : 0;

  return {
    orchestratorBreakdown,
    subAgentBreakdown,
    soloCost,
    orchestratorContribution,
    subAgentContribution,
    blendedCost,
    savingsUsd,
    savingsPct,
  };
}

export function formatUsd(amount: number, decimals = 2): string {
  return `$${amount.toFixed(decimals)}`;
}

export function formatUsdAudit(amount: number): string {
  return `$${amount.toFixed(4)}`;
}

export function formatRateCompact(rate: number): string {
  return '$' + rate.toLocaleString('en-US', { maximumFractionDigits: 6 });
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

export function formatSavingsPct(savingsPct: number): string {
  if (Math.abs(savingsPct) < 0.05) {
    return '0.0%';
  }
  if (savingsPct > 0) {
    return `-${savingsPct.toFixed(1)}%`;
  }
  return `+${Math.abs(savingsPct).toFixed(1)}%`;
}

export function formatAssumptionsSummary(
  assumptions: WorkloadAssumptions,
): string {
  const orchPct = Math.round(assumptions.orchestratorShare * 100);
  const subPct = 100 - orchPct;
  const cachePct = Math.round(assumptions.cacheHitRate * 100);
  const ratio = WORKLOAD_PROFILES[assumptions.profile].ratioLabel;
  return `${orchPct}/${subPct} split · ${cachePct}% cache hit · ${ratio}`;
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
          { action: 'subagent', resource: 'worker', effect: oversight === 'light-touch' ? 'allow' : 'ask' },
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
          ...(oversight === 'hands-on' ? [
            { action: 'edit', resource: '*', effect: 'ask' },
            { action: 'shell', resource: '*', effect: 'ask' },
          ] : []),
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
description: ${JSON.stringify(primaryRole + '. Accept scoped work from ' + orchestrator.name + '.')}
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

export const TOKEN_EXPLANATION =
  '1M tokens ≈ 750,000 English words, or about eight full books of reading and writing. The amount varies by language and content.';

export function costComparison(savingsPct: number, digits = 0): string {
  const amount = Number(Math.abs(savingsPct).toFixed(digits));
  if (amount === 0) return 'About the same cost';
  return `${amount}% ${savingsPct > 0 ? 'less' : 'more'} cost`;
}
