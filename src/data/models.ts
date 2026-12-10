import type { HarnessId, ModelSpec } from '../types/swarmpair';

/**
 * December 9, 2026 reference catalog. Standard list prices are USD per million text tokens.
 */
export const MODELS: ModelSpec[] = [
  // =========================================================================
  // MAIN AI MODELS (Flagship Planners / Deep Thinkers — displayed in tab order)
  // =========================================================================
  {
    id: 'claude-opus-5.5',
    name: 'Claude Opus 5.5',
    shortName: 'Opus 5.5',
    provider: 'Anthropic',
    apiModelId: 'claude-opus-5-5',
    openCodeProviderPrefix: 'anthropic',
    capability: 'both',
    contextWindow: '1M',
    avgTokPerSec: 118,
    recommendedEffort: 'Medium – High',
    effortNote:
      'Use Medium for everyday planning and High for tricky architecture or deep debugging. Always-on adaptive thinking handles routine judgment without needing Max.',
    configEffortValue: 'high',
    rates: {
      inputPerM: 4.0,
      cachedInputPerM: 0.2,
      outputPerM: 20.0,
    },
  },
  {
    id: 'claude-fable-5.2',
    name: 'Claude Fable 5.2',
    shortName: 'Fable 5.2',
    provider: 'Anthropic',
    apiModelId: 'claude-fable-5-2',
    openCodeProviderPrefix: 'anthropic',
    capability: 'orchestrator',
    contextWindow: '1M',
    avgTokPerSec: 111,
    recommendedEffort: 'Medium',
    effortNote:
      'Start at Medium for everyday plans—it already matches frontier quality at far lower wait times. Save High or Xhigh for your hardest multi-part blueprints.',
    configEffortValue: 'medium',
    rates: {
      inputPerM: 8.0,
      cachedInputPerM: 0.2,
      outputPerM: 40.0,
    },
  },
  {
    id: 'gemini-4-neon',
    name: 'Gemini 4 Neon',
    shortName: 'Gemini 4 Neon',
    provider: 'Google',
    apiModelId: 'gemini-4-neon',
    openCodeProviderPrefix: 'google',
    capability: 'orchestrator',
    contextWindow: '1M',
    avgTokPerSec: 94,
    recommendedEffort: 'High – Xhigh',
    effortNote:
      'Stays responsive even at High or Xhigh across huge 1M-token folders, making deep planning fast enough for everyday sessions.',
    configEffortValue: 'high',
    rates: {
      inputPerM: 3.0,
      cachedInputPerM: 0.15,
      outputPerM: 15.0,
    },
  },
  {
    id: 'gpt-6.2-astra',
    name: 'GPT-6.2 Astra',
    shortName: 'GPT-6.2 Astra',
    provider: 'OpenAI',
    apiModelId: 'gpt-6.2-astra',
    footnote: 'Uses the base text tier. Long-context requests can carry a premium.',
    openCodeProviderPrefix: 'openai',
    capability: 'orchestrator',
    contextWindow: '1M',
    avgTokPerSec: 38,
    recommendedEffort: 'High',
    effortNote:
      'Run at High for clear blueprints and Xhigh for tough root-cause problems. Avoid Max on routine prompts since it adds long waits.',
    configEffortValue: 'high',
    rates: {
      inputPerM: 8.0,
      cachedInputPerM: 0.4,
      outputPerM: 40.0,
    },
  },
  {
    id: 'gpt-6.2-sol',
    name: 'GPT-6.2 Sol',
    shortName: 'GPT-6.2 Sol',
    provider: 'OpenAI',
    apiModelId: 'gpt-6.2-sol',
    footnote: 'Uses the base text tier. Long-context requests can carry a premium.',
    openCodeProviderPrefix: 'openai',
    capability: 'both',
    contextWindow: '1.05M',
    avgTokPerSec: 63,
    recommendedEffort: 'Medium – High',
    effortNote:
      'Hits its quality-to-speed sweet spot at Medium to High. Pushing Sol to Max brings diminishing returns compared to stepping up to Astra.',
    configEffortValue: 'medium',
    rates: {
      inputPerM: 2.0,
      cachedInputPerM: 0.1,
      outputPerM: 10.0,
    },
  },

  // =========================================================================
  // HELPER AI MODELS (Worldwide Fast Workers / Searchers / Draft & Fix Engines)
  // =========================================================================
  {
    id: 'muse-ember-1.1',
    name: 'Muse Ember 1.1',
    shortName: 'Muse Ember 1.1',
    provider: 'Meta',
    apiModelId: 'muse-ember-1.1',
    openCodeProviderPrefix: 'meta',
    capability: 'subagent',
    contextWindow: '1M',
    avgTokPerSec: 342,
    recommendedEffort: 'Max',
    effortNote:
      'At 342 tok/s and $0.07/$0.35 list rates, running Max effort costs pennies while unlocking its biggest jump in accuracy on scoped tasks.',
    configEffortValue: 'max',
    rates: {
      inputPerM: 0.07,
      cachedInputPerM: 0.002,
      outputPerM: 0.35,
    },
    footnote: 'Estimate uses regular list prices. Meta’s free preview runs through December 15, 2026, at 11:59 p.m. Pacific.',
  },
  {
    id: 'deepseek-v4.1-flash-1017',
    name: 'DeepSeek V4.1 Flash 1017',
    shortName: 'DeepSeek Flash 1017',
    provider: 'DeepSeek',
    apiModelId: 'deepseek-flash',
    openCodeProviderPrefix: 'deepseek',
    capability: 'subagent',
    contextWindow: '1M',
    avgTokPerSec: 217,
    recommendedEffort: 'High (or Off for instant)',
    effortNote:
      'Supports a 1–100 thinking dial. Turn thinking Off for instant searching and cleanup, or run High–Max for tough repetitive fixes without straining budget.',
    configEffortValue: 'high',
    rates: {
      inputPerM: 0.3,
      cachedInputPerM: 0.006,
      outputPerM: 1.2,
    },
    footnote: 'Peak pricing applies on weekdays from 01:00–04:00 and 06:00–10:00 UTC, except Chinese public holidays. Other hours use the off-peak tier.',
    offPeakRates: {
      inputPerM: 0.15,
      cachedInputPerM: 0.003,
      outputPerM: 0.6,
    },
  },
  {
    id: 'claude-haiku-5.5',
    name: 'Claude Haiku 5.5',
    shortName: 'Haiku 5.5',
    provider: 'Anthropic',
    apiModelId: 'claude-haiku-5-5',
    openCodeProviderPrefix: 'anthropic',
    capability: 'subagent',
    contextWindow: '1M',
    avgTokPerSec: 257,
    recommendedEffort: 'Medium – High',
    effortNote:
      'Use Low for instant sorting and Medium–High for multi-step tool runs. Keep prompts under 100K tokens to stay on the $0.10/$0.50 base tier.',
    configEffortValue: 'medium',
    rates: {
      inputPerM: 0.1,
      cachedInputPerM: 0.01,
      outputPerM: 0.5,
    },
    footnote: 'Base rates cover prompts up to 100,000 input tokens. Above that, input, cache reads and output cost five times as much.',
  },
  {
    id: 'step-5',
    name: 'Step 5',
    shortName: 'Step 5',
    provider: 'StepFun',
    apiModelId: 'step-5',
    openCodeProviderPrefix: 'stepfun-ai',
    capability: 'subagent',
    contextWindow: '1M',
    avgTokPerSec: 118,
    recommendedEffort: 'High',
    effortNote:
      'StepFun recommends High for everyday multi-file work and Xhigh for massive projects. Skip Max unless stuck, as wait times rise sharply.',
    configEffortValue: 'high',
    rates: {
      inputPerM: 1.0,
      cachedInputPerM: 0.1,
      outputPerM: 2.7,
    },
  },
  {
    id: 'minimax-m4',
    name: 'MiniMax-M4',
    shortName: 'MiniMax-M4',
    provider: 'MiniMax',
    apiModelId: 'MiniMax-M4',
    openCodeProviderPrefix: 'minimax',
    capability: 'subagent',
    contextWindow: '1M',
    avgTokPerSec: 115,
    recommendedEffort: 'High – Max',
    effortNote:
      'Highest reasoning power under $1/1M input. Run at High for everyday building and Max when handing off demanding technical work.',
    configEffortValue: 'high',
    rates: {
      inputPerM: 0.8,
      cachedInputPerM: 0.05,
      outputPerM: 3.1,
    },
  },
  {
    id: 'glm-5.3-flash',
    name: 'GLM 5.3 Flash',
    shortName: 'GLM 5.3 Flash',
    provider: 'Z.ai',
    apiModelId: 'glm-5.3-flash',
    openCodeProviderPrefix: 'zai',
    capability: 'subagent',
    contextWindow: '1M',
    avgTokPerSec: 59,
    recommendedEffort: 'Medium',
    effortNote:
      'Sweet spot is Medium effort for fast, predictable bulk work. Avoid Max on quick loops where response time stretches out.',
    configEffortValue: 'medium',
    rates: {
      inputPerM: 0.15,
      cachedInputPerM: 0.03,
      outputPerM: 0.5,
    },
  },
  {
    id: 'minimax-m3.1-flash',
    name: 'MiniMax-M3.1-Flash',
    shortName: 'MiniMax M3.1 Flash',
    provider: 'MiniMax',
    apiModelId: 'MiniMax-M3.1-Flash',
    openCodeProviderPrefix: 'minimax',
    capability: 'subagent',
    contextWindow: '1M',
    avgTokPerSec: 135,
    recommendedEffort: 'Medium',
    effortNote:
      'Keeps strong speed (135 tok/s) at Medium effort for high-volume drafts, extraction, and structured checklists.',
    configEffortValue: 'medium',
    rates: {
      inputPerM: 0.15,
      cachedInputPerM: 0.015,
      outputPerM: 0.6,
    },
  },
  {
    id: 'mimo-v2.6-pro',
    name: 'MiMo-V2.6-Pro',
    shortName: 'MiMo-V2.6-Pro',
    provider: 'Xiaomi',
    apiModelId: 'mimo-v2.6-pro',
    openCodeProviderPrefix: 'xiaomi',
    capability: 'subagent',
    contextWindow: '1M',
    avgTokPerSec: 53,
    recommendedEffort: 'Medium',
    effortNote:
      'Best at Medium effort on repeated-context sessions where its ultra-low $0.0036/1M cache reads slash long-session costs.',
    configEffortValue: 'medium',
    rates: {
      inputPerM: 0.435,
      cachedInputPerM: 0.0036,
      outputPerM: 0.87,
    },
  },
  {
    id: 'qwen4-35b-a3b',
    name: 'Qwen4 35B A3B',
    shortName: 'Qwen4 35B A3B',
    provider: 'Qwen',
    apiModelId: 'qwen4-35b-a3b',
    openCodeProviderPrefix: 'alibaba',
    capability: 'subagent',
    contextWindow: '984K',
    avgTokPerSec: 180,
    recommendedEffort: 'High',
    effortNote:
      'Tiny active size delivers 180 tok/s at $0.06/$0.36, so High effort stays snappy for fast scanning, translation, and bulk templates.',
    configEffortValue: 'high',
    rates: {
      inputPerM: 0.06,
      cachedInputPerM: 0.003,
      outputPerM: 0.36,
    },
  },
  {
    id: 'claude-sonnet-5.5',
    name: 'Claude Sonnet 5.5',
    shortName: 'Sonnet 5.5',
    provider: 'Anthropic',
    apiModelId: 'claude-sonnet-5-5',
    openCodeProviderPrefix: 'anthropic',
    capability: 'subagent',
    contextWindow: '1M',
    avgTokPerSec: 140,
    recommendedEffort: 'Medium',
    effortNote:
      'Run at Medium for clean, fast follow-through on clear plans. If a task demands Max on Sonnet, hand that step back to Opus or Fable.',
    configEffortValue: 'medium',
    rates: {
      inputPerM: 2.0,
      cachedInputPerM: 0.1,
      outputPerM: 10.0,
    },
  },
  {
    id: 'gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen',
    shortName: 'Gemini 4 Hydrogen',
    provider: 'Google',
    apiModelId: 'gemini-4-hydrogen',
    openCodeProviderPrefix: 'google',
    capability: 'subagent',
    contextWindow: '1M',
    avgTokPerSec: 181,
    recommendedEffort: 'Low – Medium',
    effortNote:
      'At Low effort it is one of the fastest high-accuracy models available; bump to Medium for complex multi-document edits.',
    configEffortValue: 'medium',
    rates: {
      inputPerM: 1.5,
      cachedInputPerM: 0.075,
      outputPerM: 7.5,
    },
  },
  {
    id: 'gemini-3.8-flash',
    name: 'Gemini 3.8 Flash',
    shortName: 'Gemini 3.8 Flash',
    provider: 'Google',
    apiModelId: 'gemini-3.8-flash',
    openCodeProviderPrefix: 'google',
    capability: 'subagent',
    contextWindow: '1M',
    recommendedEffort: 'Low – Medium',
    effortNote:
      'Best at Low–Medium for fast reading, search sweeps, and quick visual tweaks while introductory pricing runs through Dec 31, 2026.',
    configEffortValue: 'low',
    rates: {
      inputPerM: 0.75,
      cachedInputPerM: 0.075,
      outputPerM: 3.75,
    },
    footnote: 'Introductory input and output rates through December 31, 2026. Google lists $1.50 input and $7.50 output from January 1, 2027.',
  },
  {
    id: 'gpt-6-luna',
    name: 'GPT-6 Luna',
    shortName: 'GPT-6 Luna',
    provider: 'OpenAI',
    apiModelId: 'gpt-6-luna',
    openCodeProviderPrefix: 'openai',
    capability: 'subagent',
    contextWindow: '1M',
    avgTokPerSec: 157,
    recommendedEffort: 'Low',
    effortNote:
      'Fastest time-per-task on Artificial Analysis at Low effort (0.4 min). Best kept at Low for rapid OpenAI single-key cleanup; for harder reasoning, Muse Ember 1.1 or Haiku 5.5 pull ahead.',
    configEffortValue: 'low',
    rates: {
      inputPerM: 0.1,
      cachedInputPerM: 0.01,
      outputPerM: 0.5,
    },
  },
];

export const MODEL_BY_ID: Record<string, ModelSpec> = Object.fromEntries(
  MODELS.map((model) => [model.id, model]),
);

export const ORCHESTRATOR_MODELS: ModelSpec[] = MODELS.filter(
  (model) => model.capability === 'orchestrator' || model.capability === 'both',
);


export const HARNESS_OPTIONS: HarnessId[] = [
  'Claude Code',
  'OpenCode',
  'Codex CLI',
  'Antigravity',
  'Cline',
];

export const DEFAULT_ORCHESTRATOR_ID = 'claude-opus-5.5';
