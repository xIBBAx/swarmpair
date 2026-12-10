import type { ProviderName } from '../types/swarmpair';

export interface ExternalLinkItem {
  label: string;
  url: string;
}

export const PROVIDER_PRICING_LINKS: Record<ProviderName, ExternalLinkItem> = {
  Anthropic: {
    label: 'Anthropic API Pricing',
    url: 'https://platform.claude.com/docs/en/about-claude/pricing',
  },
  Google: {
    label: 'Google Gemini API Pricing',
    url: 'https://ai.google.dev/gemini-api/docs/pricing',
  },
  OpenAI: {
    label: 'OpenAI API Pricing',
    url: 'https://developers.openai.com/api/docs/pricing',
  },
  Meta: {
    label: 'Meta Model API Docs',
    url: 'https://dev.meta.ai/docs/pricing-rate-limits',
  },
  DeepSeek: {
    label: 'DeepSeek API Pricing',
    url: 'https://api-docs.deepseek.com/quick_start/pricing',
  },
  StepFun: {
    label: 'StepFun Open Platform',
    url: 'https://platform.stepfun.ai/docs/en/guides/pricing/details',
  },
  'Z.ai': {
    label: 'Z.ai Developer Pricing',
    url: 'https://docs.z.ai/guides/overview/pricing',
  },
  MiniMax: {
    label: 'MiniMax Open Platform',
    url: 'https://platform.minimax.io/docs/pricing/overview',
  },
  Xiaomi: {
    label: 'Xiaomi MiMo Platform',
    url: 'https://mimo.mi.com/docs/price',
  },
  Qwen: {
    label: 'Alibaba Cloud Model Studio',
    url: 'https://www.alibabacloud.com/help/en/model-studio/qwen4-35b-a3b',
  },
  Custom: {
    label: 'OpenRouter Model Directory',
    url: 'https://openrouter.ai/models',
  },
};


export const ARTIFICIAL_ANALYSIS_LINK: ExternalLinkItem = {
  label: 'Artificial Analysis Leaderboard',
  url: 'https://artificialanalysis.ai/leaderboards/models',
};

export const HARNESS_LINKS: Record<string, ExternalLinkItem[]> = {
  'Claude Code': [
    { label: 'Claude Code on GitHub', url: 'https://github.com/anthropics/claude-code' },
    {
      label: 'Claude Code Docs',
      url: 'https://code.claude.com/docs/en/overview',

    },
  ],
  OpenCode: [
    {
      label: 'OpenCode',
      url: 'https://github.com/anomalyco/opencode',

    },
  ],
  'Codex CLI': [
    {
      label: 'OpenAI Codex CLI',
      url: 'https://github.com/openai/codex',

    },
  ],
  Antigravity: [
    {
      label: 'Google Antigravity',
      url: 'https://antigravity.google',

    },
  ],
  Cline: [
    {
      label: 'Cline',
      url: 'https://github.com/cline/cline',

    },
  ],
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
