export const OVERSIGHT = {
  'hands-on': {
    label: 'Hands-on',
    checkpoints: 3,
    description: 'You approve the plan, each big edit, and the final result.',
    instruction:
      'Show me the plan and wait for my approval before handing off. Ask me before each substantial edit. Bring me the final work for review.',
    rule: 'Plan → You approve → Check big edits → Final review',
  },
  balanced: {
    label: 'Balanced',
    checkpoints: 2,
    description: 'You approve the plan and review the final result.',
    instruction:
      'Show me the plan and wait for my approval before handing off. Let the helper finish the agreed work, then bring me the result for review.',
    rule: 'Plan → You approve → Helper builds → Final review',
  },
  'light-touch': {
    label: 'Light touch',
    checkpoints: 1,
    description: 'Work starts automatically. You review the finished work.',
    instruction: 'Hand the plan to the helper when it is ready. Bring me the finished work for review.',
    rule: 'Plan → Helper builds → You review',
  },
} as const;

export type Oversight = keyof typeof OVERSIGHT;

export const LENSES = ['All work', 'Writing & Research', 'Coding & Apps', 'Bulk Cleanup'] as const;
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

export const SCENARIOS = {
  page: {
    name: 'Draft a page',
    plan: 'Draft the opening for a neighborhood repair day.',
    action: 'The helper drafts the sections and checks the wording.',
    tweak: ['Lead with the offer', 'Lead with the story'],
    result: [
      '“Bring a broken lamp on Saturday. A volunteer will help you fix it.”',
      '“One broken lamp started our repair day. This Saturday, bring yours.”',
    ],
  },
  notes: {
    name: 'Summarize 40 notes',
    plan: 'Group the workshop feedback and choose the lead finding.',
    action: 'The helper summarizes the groups and keeps source references.',
    tweak: ['Lead with themes', 'Lead with decisions'],
    result: [
      'Participants wanted clearer instructions and more time for questions.',
      'Send a one-page guide before the next workshop and reserve time for questions.',
    ],
  },
  files: {
    name: 'Tidy 20 files',
    plan: 'Keep the original field names or use consistent lowercase names.',
    action: 'The helper applies the agreed rule across the files.',
    tweak: ['Format only', 'Normalize field names'],
    result: ['{ "Item Name": "Lamp", "Quantity": 2 }', '{ "item_name": "Lamp", "quantity": 2 }'],
  },
} as const;
