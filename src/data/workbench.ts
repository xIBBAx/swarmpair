export const OVERSIGHT = {
  'hands-on': {
    label: 'Hands-on',
    checkpoints: 3,
    description: 'You approve the plan, each big edit, and the final result.',
    rule: 'Plan → You approve → Check big edits → Final review',
  },
  balanced: {
    label: 'Balanced',
    checkpoints: 2,
    description: 'You approve the plan and review the final result.',
    rule: 'Plan → You approve → Helper builds → Final review',
  },
  'light-touch': {
    label: 'Light touch',
    checkpoints: 1,
    description:
      'The helper starts automatically. You review the finished work.',
    rule: 'Plan → Helper builds → You review',
  },
} as const;

export type Oversight = keyof typeof OVERSIGHT;
export type BotReaction = 'heart' | 'check' | 'handoff' | null;

export const LENSES = [
  'All work',
  'Writing & Research',
  'Coding & Apps',
  'Bulk Cleanup',
] as const;
export type WorkLens = (typeof LENSES)[number];

const helperLenses: Record<Exclude<WorkLens, 'All work'>, readonly string[]> = {
  'Writing & Research': [
    'muse-ember-1.1',
    'glm-5.3-flash',
    'claude-sonnet-5.5',
    'claude-haiku-5.5',
    'mimo-v2.6-pro',
    'gemini-3.8-flash',
    'gemini-4-hydrogen',
    'minimax-m3.1-flash',
  ],
  'Coding & Apps': [
    'deepseek-v4.1-flash-1017',
    'step-5',
    'minimax-m4',
    'claude-sonnet-5.5',
    'claude-opus-5.5',
    'gpt-6.2-sol',
    'gemini-4-hydrogen',
  ],
  'Bulk Cleanup': [
    'deepseek-v4.1-flash-1017',
    'muse-ember-1.1',
    'qwen4-35b-a3b',
    'minimax-m3.1-flash',
    'gpt-6-luna',
    'claude-haiku-5.5',
  ],
};

export function fitsLens(helperId: string, lens: WorkLens) {
  return lens !== 'All work' && helperLenses[lens].includes(helperId);
}
