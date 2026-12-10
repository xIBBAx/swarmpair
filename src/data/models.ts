import type { ModelSpec, ProviderName } from '../types/swarmpair';

// Direct-provider standard text prices in USD per million. DeepSeek uses peak here.
// Dates and conditions are linked in the rate sheet and model picker.
type CoreRow = [
  string,
  string,
  ProviderName,
  string,
  string,
  string,
  string,
  number,
  number,
  number,
];
// prettier-ignore
const core: CoreRow[] = [
  ["claude-opus-5.5", "Claude Opus 5.5", "Anthropic", "anthropic", "claude-opus-5-5", "Deep planner", "2026-09-22", 4, 0.2, 20],
  ["claude-fable-5.2", "Claude Fable 5.2", "Anthropic", "anthropic", "claude-fable-5-2", "Deep reasoning", "2026-11-09", 8, 0.2, 40],
  ["gemini-4-neon", "Gemini 4 Neon", "Google", "google", "gemini-4-neon", "Visual reasoning", "2026-11-18", 3, 0.15, 15],
  ["gpt-6.2-astra", "GPT-6.2 Astra", "OpenAI", "openai", "gpt-6.2-astra", "Deep reasoning", "2026-11-17", 8, 0.4, 40],
  ["gpt-6.2-sol", "GPT-6.2 Sol", "OpenAI", "openai", "gpt-6.2-sol", "General planner", "2026-11-17", 2, 0.1, 10],
  ["deepseek-v4-pro", "DeepSeek V4 Pro 0813", "DeepSeek", "deepseek", "deepseek-v4-pro", "Deep reasoning", "2026-08-13", 1.32, 0.044, 3.96],
  ["claude-haiku-5.5", "Claude Haiku 5.5", "Anthropic", "anthropic", "claude-haiku-5-5", "Quick scout", "2026-10-07", 0.1, 0.01, 0.5],
  ["deepseek-v4.1-flash-1017", "DeepSeek V4.1 Flash 1017", "DeepSeek", "deepseek", "deepseek-flash", "Parallel builder", "2026-10-17", 0.3, 0.006, 1.2],
  ["gemini-3.8-flash", "Gemini 3.8 Flash", "Google", "google", "gemini-3.8-flash", "Visual drafts", "2026-09-02", 0.75, 0.075, 3.75],
  ["claude-sonnet-5.5", "Claude Sonnet 5.5", "Anthropic", "anthropic", "claude-sonnet-5-5", "Versatile builder", "2026-09-28", 2, 0.1, 10],
  ["gpt-6.1-terra", "GPT-6.1 Terra", "OpenAI", "openai", "gpt-6.1-terra", "Versatile builder", "2026-10-26", 1, 0.05, 5],
  ["local-qwen3.8-27b", "Qwen3.8-27B (local)", "Qwen", "lmstudio", "Qwen3.8-27B", "Local weights", "2026-08-14", 0, 0, 0],
  ["claude-fable-5.1", "Claude Fable 5.1", "Anthropic", "anthropic", "claude-fable-5-1", "Deep reasoning", "2026-09-01", 10, 0.25, 50],
  ["claude-opus-5", "Claude Opus 5", "Anthropic", "anthropic", "claude-opus-5", "Deep planner", "2026-07-24", 5, 0.5, 25],
  ["gpt-6.1-sol", "GPT-6.1 Sol", "OpenAI", "openai", "gpt-6.1-sol", "General planner", "2026-09-29", 2, 0.1, 10],
  ["gemini-4-carbon", "Gemini 4 Carbon", "Google", "google", "gemini-4-carbon", "Deep reasoning", "2026-11-10", 4, 0.2, 20],
  ["claude-opus-4.6", "Claude Opus 4.6", "Anthropic", "anthropic", "claude-opus-4-6", "Parallel coding", "2026-02-04", 5, 0.5, 25],
  ["gemini-4-hydrogen", "Gemini 4 Hydrogen", "Google", "google", "gemini-4-hydrogen", "Fast all-rounder", "2026-11-12", 1.5, 0.075, 7.5],
  ["gemini-3.6-flash", "Gemini 3.6 Flash", "Google", "google", "gemini-3.6-flash", "Fast all-rounder", "2026-07-21", 0.75, 0.075, 3.75],
  ["gpt-6-luna", "GPT-6 Luna", "OpenAI", "openai", "gpt-6-luna", "Lightweight worker", "2026-09-22", 0.1, 0.01, 0.5],
  ["glm-5.3-flash", "GLM-5.3-Flash", "Z.ai", "zai", "glm-5.3-flash", "Fast all-rounder", "2026-08-26", 0.15, 0.03, 0.5],
  ["glm-5.2", "GLM-5.2", "Z.ai", "zai", "glm-5.2", "Reasoning model", "2026-06-13", 1.4, 0.26, 4.4],
  ["muse-ember-1.1", "Muse Ember 1.1", "Meta", "meta", "muse-ember-1.1", "Lightweight worker", "2026-12-08", 0.07, 0.002, 0.35],
  ["step-5", "Step 5", "StepFun", "stepfun-ai", "step-5", "General reasoner", "2026-12-01", 1, 0.1, 2.7],
  ["minimax-m4", "MiniMax-M4", "MiniMax", "minimax", "MiniMax-M4", "General reasoner", "2026-12-03", 0.8, 0.05, 3.1],
  ["minimax-m3.1-flash", "MiniMax-M3.1-Flash", "MiniMax", "minimax", "MiniMax-M3.1-Flash", "Lightweight worker", "2026-10-19", 0.15, 0.015, 0.6],
  ["mimo-v2.6-pro", "MiMo-V2.6-Pro", "Xiaomi", "xiaomi", "mimo-v2.6-pro", "General reasoner", "2026-09-22", 0.435, 0.0036, 0.87],
  ["qwen4-35b-a3b", "Qwen4 35B-A3B", "Qwen", "alibaba", "qwen4-35b-a3b", "Hosted weights", "2026-12-04", 0.06, 0.003, 0.36],
  ["local-qwen3.6-35b-a3b", "Qwen3.6-35B-A3B (local)", "Qwen", "lmstudio", "Qwen3.6-35B-A3B", "Local weights", "2026-04-17", 0, 0, 0],
  ["local-qwen4-35b-a3b", "Qwen4-35B-A3B (local)", "Qwen", "lmstudio", "Qwen4-35B-A3B", "Local weights", "2026-12-04", 0, 0, 0],
];
const flagships = new Set([
  'claude-opus-5.5',
  'claude-fable-5.2',
  'gemini-4-neon',
  'gpt-6.2-astra',
  'gpt-6.2-sol',
  'deepseek-v4-pro',
  'claude-fable-5.1',
  'claude-opus-5',
  'gpt-6.1-sol',
  'gemini-4-carbon',
  'claude-opus-4.6',
]);

const notes: Record<string, string> = {
  'claude-haiku-5.5': 'Base price for prompts up to 100k input tokens.',
  'gemini-3.8-flash': 'Introductory standard text rates through December 31, 2026.',
  'deepseek-flash':
    'Peak rates on weekdays from 01:00–04:00 and 06:00–10:00 UTC, excluding Chinese public holidays.',
};
const prices = (inputPerM: number, cachedInputPerM: number, outputPerM: number) => ({
  inputPerM,
  cachedInputPerM,
  outputPerM,
});
export const MODELS: ModelSpec[] = core.map(
  ([id, name, provider, prefix, api, trait, released, read, cached, write]) => {
    const local = prefix === 'lmstudio';
    return {
      id,
      name,
      provider,
      tier: flagships.has(id) ? 'flagship' : 'small',
      trait,
      released,
      shortName: name
        .replace(/^Claude /, '')
        .replace(/ 1017$/, '')
        .replace(/ \(local\)$/, ''),
      local,
      apiModelId: api,
      openCodeProviderPrefix: prefix,
      source: local ? 'https://huggingface.co/Qwen/' + api : undefined,
      footnote: local
        ? 'Self-hosted weights have no per-token API charge. Hardware and electricity are separate.'
        : (notes[api] ?? (provider === 'DeepSeek' ? notes['deepseek-flash'] : undefined)),
      rates: prices(read, cached, write),
      offPeakRates: provider === 'DeepSeek' ? prices(read / 2, cached / 2, write / 2) : undefined,
    };
  },
);
export const MODEL_BY_ID: Record<string, ModelSpec> = Object.assign(
  Object.create(null),
  Object.fromEntries(MODELS.map((m) => [m.id, m])),
);
export const DEFAULT_ORCHESTRATOR_ID = 'claude-opus-5.5';

let pending: Promise<ModelSpec[]> | undefined;
export function loadDirectory() {
  return (pending ??= import('./directory.json')
    .then(({ default: rows }) => {
      for (const row of rows) {
        const [api, name, released, tier, read, cached, write] = row as [
          string,
          string,
          string,
          number,
          number,
          number,
          number,
        ];
        const id = 'or/' + api;
        if (MODEL_BY_ID[id]) continue;
        const model: ModelSpec = {
          id,
          name,
          shortName: name,
          provider: 'Custom',
          publisher: api.split('/')[0],
          openCodeProviderPrefix: 'openrouter',
          apiModelId: api,
          trait: tier === 1 ? 'General planner' : 'Tool calling',
          tier: (['small', 'flagship', 'search'] as const)[tier] ?? 'search',
          released,
          source: 'https://openrouter.ai/' + api,
          rates: prices(read, cached, write),
          footnote:
            'OpenRouter route price. Input uses the ordinary rate where a cache discount is unpublished.',
        };
        MODEL_BY_ID[id] = model;
      }
      return Object.values(MODEL_BY_ID);
    })
    .catch((error) => {
      pending = undefined;
      throw error;
    }));
}

// User-entered models have no verified release, rates or routing configuration.
export function unlistedModel(name: string) {
  const clean = name.trim().slice(0, 80);
  if (!clean || /[\u0000-\u001f]/u.test(clean)) return null;
  const id = 'unlisted/' + encodeURIComponent(clean).replaceAll('_', '%5F');
  return (MODEL_BY_ID[id] ??= {
    id,
    name: clean,
    shortName: clean,
    provider: 'Custom',
    publisher: 'Your model',
    tier: 'search',
    trait: 'Unlisted model',
    rates: null,
    openCodeProviderPrefix: 'YOUR_PROVIDER_ID',
    apiModelId: 'YOUR_MODEL_ID',
  });
}

export const speedSource = 'https://zerotwo.ai/llm-speed-benchmark';
// ZeroTwo, Dec 8, 2026. Median seconds to first token, not time to finish a task.
export const firstTokenSeconds: Readonly<Record<string, number>> = {
  'gpt-6-luna': 0.8,
  'deepseek-v4.1-flash-1017': 0.88,
  'claude-haiku-5.5': 1.02,
  'claude-sonnet-5.5': 1.06,
  'gpt-6.2-sol': 1.08,
  'deepseek-v4-pro': 1.13,
  'gpt-6.1-terra': 1.37,
  'claude-opus-5.5': 1.55,
  'gpt-6.2-astra': 1.69,
  'gemini-3.8-flash': 1.88,
  'gemini-4-hydrogen': 5.25,
};
