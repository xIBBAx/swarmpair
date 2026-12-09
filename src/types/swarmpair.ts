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

export type DeepSeekTier = 'peak' | 'off-peak';

export type WorkloadProfileId = 'heavy-read' | 'balanced' | 'heavy-gen';

export type HarnessId =
  | 'Claude Code'
  | 'OpenCode'
  | 'Codex CLI'
  | 'Antigravity'
  | 'Roo / Cline';

export type PairingStatus = 'seeded_draft' | 'community_cited' | 'community_local';

export interface PricingRates {
  inputPerM: number;
  cachedInputPerM: number;
  outputPerM: number;
}

export interface OrchestratorAccent {
  hex: string;
  tint: string;
  border: string;
  darkHex: string;
  darkTint: string;
}

export interface ModelSpec {
  id: string;
  name: string;
  shortName: string;
  provider: ProviderName;
  apiModelId: string;
  openCodeProviderPrefix: string;
  releaseMonth: string;
  capability: ModelRoleCapability;
  contextWindow: string;
  speedTier: string;
  /** Verified median throughput (tok/s) from Artificial Analysis Dec 2026 where published */
  avgTokPerSec?: number;
  /** Published Artificial Analysis Intelligence Index v5 score (Dec 2026) */
  aaIntelligenceIndex?: number;
  /** Recommended thinking / reasoning effort level for everyday pairing use */
  recommendedEffort: string;
  /** Plain-English explanation of why this thinking setting works best */
  effortNote: string;
  /** Optional machine-readable effort string for developer configs */
  configEffortValue?: string;
  rates: PricingRates;
  offPeakRates?: PricingRates;
  accent?: OrchestratorAccent;
  footnote?: string;
  isCustom?: boolean;
}

export interface SkillTag {
  id: string;
  label: string;
  votes: number;
  isCustom?: boolean;
}

export type SkillCategory = 'underrated' | 'overrated';

export interface Citation {
  source: 'X' | 'Reddit' | 'GitHub' | 'HN' | 'Web';
  author: string;
  url: string;
  excerpt: string;
  date: string;
}

export interface PairingConfigs {
  openCodeJson: string;
  claudeCodeAgentMd: string;
}

export interface PairingEntry {
  id: string;
  orchestratorId: string;
  subAgentId: string;
  primaryRole: string;
  harnesses: string[];
  whyDevsPair: string;
  watchOutFor: string;
  tradeOffSummary: string;
  /** Optional pairing-specific override for helper thinking effort */
  recommendedHelperEffort?: string;
  /** Optional pairing-specific plain-English note on thinking levels for this pair */
  effortGuidance?: string;
  underratedSkills: SkillTag[];
  overratedSkills: SkillTag[];
  status: PairingStatus;
  votes: number;
  citations: Citation[];
  configs: PairingConfigs;
  customSubAgent?: ModelSpec;
  createdAt?: string;
}

export interface WorkloadAssumptions {
  profile: WorkloadProfileId;
  cacheHitRate: number; // 0.00 to 0.95
  orchestratorShare: number; // 0.05 to 0.50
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
  savingsUsd: number;
  savingsPct: number;
}

export interface EnrichedPairing {
  pairing: PairingEntry;
  orchestrator: ModelSpec;
  subAgent: ModelSpec;
  economics: PairingEconomics;
  totalVotes: number;
  userVoted: boolean;
  underratedSkills: SkillTag[];
  overratedSkills: SkillTag[];
  topUnderrated: SkillTag;
  topOverrated: SkillTag;
}

export type GridSortOption = 'cost' | 'votes' | 'speed';

export type SortField = 'blendedCost' | 'savingsPct' | 'votes' | 'subAgentName';
export type SortDirection = 'asc' | 'desc';

export type ShareCardTheme = 'light' | 'dark';
