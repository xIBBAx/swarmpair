import type { ProviderName } from '../types/swarmpair';

export interface ExternalLinkItem {
  label: string;
  url: string;
  toolKey?: string;
  description?: string;
}

export const PROVIDER_PRICING_LINKS: Record<ProviderName, ExternalLinkItem> = {
  Anthropic: {
    label: 'Anthropic API Pricing',
    url: 'https://platform.claude.com/docs/en/about-claude/pricing',
    description: 'Official Claude Fable 5.2, Opus 5.5, Sonnet 5.5 & Haiku 5.5 rates',
  },
  Google: {
    label: 'Google Gemini API Pricing',
    url: 'https://ai.google.dev/gemini-api/docs/pricing',
    description: 'Official Gemini 4 Neon, Hydrogen & Flash rates',
  },
  OpenAI: {
    label: 'OpenAI API Pricing',
    url: 'https://developers.openai.com/api/docs/pricing',
    description: 'Official GPT-6.2 Astra, Sol & GPT-6 Luna rates',
  },
  Meta: {
    label: 'Meta Model API Docs',
    url: 'https://dev.meta.ai/docs/pricing-rate-limits',
    description: 'Official Meta Muse Ember 1.1 API pricing & docs',
  },
  DeepSeek: {
    label: 'DeepSeek API Pricing',
    url: 'https://api-docs.deepseek.com/quick_start/pricing',
    description: 'Official DeepSeek V4.1 Flash 1017 peak & off-peak schedule',
  },
  StepFun: {
    label: 'StepFun Open Platform',
    url: 'https://platform.stepfun.ai/docs/en/guides/pricing/details',
    description: 'Official Step 5 API rates & thinking effort controls',
  },
  'Z.ai': {
    label: 'Z.ai Developer Pricing',
    url: 'https://docs.z.ai/guides/overview/pricing',
    description: 'Official GLM 5.3 Flash & GLM 5.4 rates',
  },
  MiniMax: {
    label: 'MiniMax Open Platform',
    url: 'https://platform.minimax.io/docs/pricing/overview',
    description: 'Official MiniMax-M4 & MiniMax-M3.1-Flash rates',
  },
  Xiaomi: {
    label: 'Xiaomi MiMo Platform',
    url: 'https://mimo.mi.com/docs/price',
    description: 'Official MiMo-V2.6-Pro & Flash API rates',
  },
  Qwen: {
    label: 'Alibaba Cloud Model Studio',
    url: 'https://www.alibabacloud.com/help/en/model-studio/qwen4-35b-a3b',
    description: 'Official Qwen4 35B A3B & Qwen4 Max API pricing',
  },
  Custom: {
    label: 'OpenRouter Model Directory',
    url: 'https://openrouter.ai/models',
    description: 'Live multi-provider API rate directory',
  },
};

export const DIRECTORY_PRICING_LINK: ExternalLinkItem = {
  label: 'OpenRouter Live Model Directory',
  url: 'https://openrouter.ai/models',
  toolKey: 'OpenRouter',
};

export const ARTIFICIAL_ANALYSIS_LINK: ExternalLinkItem = {
  label: 'Artificial Analysis Leaderboard',
  url: 'https://artificialanalysis.ai/leaderboards/models',
};

export const HARNESS_LINKS: Record<string, ExternalLinkItem[]> = {
  'Claude Code': [
    {
      label: 'Claude Code Docs',
      url: 'https://code.claude.com/docs/en/overview',
      toolKey: 'Claude Code',
    },
  ],
  OpenCode: [
    {
      label: 'OpenCode',
      url: 'https://opencode.ai',
      toolKey: 'OpenCode',
    },
  ],
  'Codex CLI': [
    {
      label: 'OpenAI Codex CLI',
      url: 'https://github.com/openai/codex',
      toolKey: 'Codex CLI',
    },
  ],
  Antigravity: [
    {
      label: 'Google Antigravity',
      url: 'https://antigravity.google',
      toolKey: 'Antigravity',
    },
  ],
  'Roo / Cline': [
    {
      label: 'Roo Code',
      url: 'https://roocode.com',
      toolKey: 'Roo Code',
    },
    {
      label: 'Cline',
      url: 'https://github.com/cline/cline',
      toolKey: 'Cline',
    },
  ],
};

export const ALL_HARNESS_LINKS: ExternalLinkItem[] = [
  {
    label: 'Claude Code Docs',
    url: 'https://code.claude.com/docs/en/overview',
    toolKey: 'Claude Code',
  },
  { label: 'OpenCode', url: 'https://opencode.ai', toolKey: 'OpenCode' },
  {
    label: 'OpenAI Codex CLI',
    url: 'https://github.com/openai/codex',
    toolKey: 'Codex CLI',
  },
  {
    label: 'Antigravity',
    url: 'https://antigravity.google',
    toolKey: 'Antigravity',
  },
  { label: 'Roo Code', url: 'https://roocode.com', toolKey: 'Roo Code' },
  {
    label: 'Cline',
    url: 'https://github.com/cline/cline',
    toolKey: 'Cline',
  },
];

export const COMMUNITY_HUB_LINKS: ExternalLinkItem[] = [
  { label: 'r/ClaudeAI', url: 'https://www.reddit.com/r/ClaudeAI/' },
  { label: 'r/LLMDevs', url: 'https://www.reddit.com/r/LLMDevs/' },
  { label: 'r/LocalLLaMA', url: 'https://www.reddit.com/r/LocalLLaMA/' },
];

export const METHODOLOGY_REFERENCE_LINK: ExternalLinkItem = {
  label: 'Epoch AI Benchmarks',
  url: 'https://epoch.ai/benchmarks',
};

export const CREATOR_LINK: ExternalLinkItem = {
  label: 'Ibrahim Sultan',
  url: 'https://ibrahimsultan.com',
};

export function getHarnessLinksForList(harnesses: string[]): ExternalLinkItem[] {
  const seen = new Set<string>();
  const resolved: ExternalLinkItem[] = [];

  for (const name of harnesses) {
    const matches = HARNESS_LINKS[name];
    if (!matches) continue;
    for (const item of matches) {
      if (!seen.has(item.url)) {
        seen.add(item.url);
        resolved.push(item);
      }
    }
  }

  return resolved;
}
