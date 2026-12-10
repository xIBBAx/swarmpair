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
      'Show me the plan and wait for my approval before handing off. Let the workers finish the agreed batches, then bring me the result for review.',
    rule: 'Plan → You approve → Workers run → Final review',
  },
  'light-touch': {
    label: 'Light touch',
    checkpoints: 1,
    description: 'Work starts automatically. You review the finished work.',
    instruction:
      'Hand the plan to the helper when it is ready. Bring me the finished work for review.',
    rule: 'Plan → Workers run → You review',
  },
} as const;

export type Oversight = keyof typeof OVERSIGHT;

export const SCENARIOS = {
  page: {
    name: 'Draft a page',
    plan: 'Draft the opening for a neighborhood repair day.',
    action: 'Three helpers draft an opening, an invitation and a closing line.',
    tweak: ['Lead with the offer', 'Lead with the story'],
    result: [
      '“Bring a broken lamp on Saturday. A volunteer will help you fix it.”',
      '“One broken lamp started our repair day. This Saturday, bring yours.”',
    ],
  },
  notes: {
    name: 'Summarize 40 notes',
    plan: 'Group the workshop feedback and choose the lead finding.',
    action: 'Helpers summarize separate groups of notes and keep the source references.',
    tweak: ['Lead with themes', 'Lead with decisions'],
    result: [
      'Participants wanted clearer instructions and more time for questions.',
      'Send a one-page guide before the next workshop and reserve time for questions.',
    ],
  },
  files: {
    name: 'Tidy 20 files',
    plan: 'Keep the original field names or use consistent lowercase names.',
    action: 'Helpers tidy separate batches of files using your rule.',
    tweak: ['Format only', 'Normalize field names'],
    result: ['{ "Item Name": "Lamp", "Quantity": 2 }', '{ "item_name": "Lamp", "quantity": 2 }'],
  },
} as const;
