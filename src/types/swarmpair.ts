export type ProviderName =
  | 'Anthropic'
  | 'Google'
  | 'OpenAI'
  | 'Meta'
  | 'DeepSeek'
  | 'StepFun'
  | 'Z.ai'
  | 'MiniMax'
  | 'Xiaomi'
  | 'Qwen'
  | 'Custom';
export type ModelRoleCapability = 'orchestrator' | 'subagent' | 'both';
export type HarnessId = 'Claude Code' | 'OpenCode' | 'Codex CLI' | 'Antigravity' | 'Cline';
export type DeepSeekTier = 'peak' | 'off-peak';
export type WorkloadProfileId = 'heavy-read' | 'balanced' | 'heavy-gen';
export type ActiveSheet =
  { kind: 'none' } | { kind: 'share' } | { kind: 'rates' } | { kind: 'custom-helper' };
export type CostDelta =
  | { direction: 'saving'; pct: number; usdSaved: number }
  | { direction: 'neutral'; pct: 0; usdSaved: 0 }
  | { direction: 'costlier'; pct: number; usdExtra: number };
export type ScenarioId = 'page' | 'notes' | 'files';
export type HandoffState =
  | { phase: 'idle'; scenarioId: ScenarioId }
  | { phase: 'planning'; scenarioId: ScenarioId }
  | { phase: 'awaiting-human'; scenarioId: ScenarioId; gate: 'plan' | 'edit' }
  | { phase: 'executing'; scenarioId: ScenarioId }
  | { phase: 'complete'; scenarioId: ScenarioId; approved: boolean };
export type SpeedLabel = 'Instant' | 'Very fast' | 'Fast' | 'Steady' | 'Unlisted';
export type ShareCardTheme = 'light' | 'dark';

export interface PricingRates {
  inputPerM: number;
  cachedInputPerM: number;
  outputPerM: number;
}
export interface ModelSpec {
  id: string;
  name: string;
  shortName: string;
  provider: ProviderName;
  apiModelId: string;
  openCodeProviderPrefix: string;
  capability: ModelRoleCapability;
  contextWindow: string;
  avgTokPerSec?: number;
  recommendedEffort: string;
  effortNote: string;
  configEffortValue?: string;
  rates: PricingRates;
  offPeakRates?: PricingRates;
  footnote?: string;
  isCustom?: boolean;
}
export interface PairingEntry {
  id: string;
  orchestratorId: string;
  subAgentId: string;
  primaryRole: string;
  harnesses: string[];
  strengths: string[];
  cautions: string[];
  recommendedHelperEffort?: string;
  effortGuidance?: string;
  customSubAgent?: ModelSpec;
}
export interface PairingConfigs {
  openCodeJson: string;
  claudeCodeAgentMd: string;
}
export interface WorkloadAssumptions {
  profile: WorkloadProfileId;
  cacheHitRate: number;
  orchestratorShare: number;
  deepseekTier: DeepSeekTier;
}
export interface ModelCostBreakdown {
  uncachedInputPerM: number;
  cachedInputPerM: number;
  outputPerM: number;
  effectivePerM: number;
  ratesUsed: PricingRates;
  usedOffPeak: boolean;
}
export interface PairingEconomics {
  orchestratorBreakdown: ModelCostBreakdown;
  subAgentBreakdown: ModelCostBreakdown;
  soloCost: number;
  orchestratorContribution: number;
  subAgentContribution: number;
  blendedCost: number;
  delta: CostDelta;
}
export interface EnrichedPairing {
  pairing: PairingEntry;
  orchestrator: ModelSpec;
  subAgent: ModelSpec;
  economics: PairingEconomics;
}
