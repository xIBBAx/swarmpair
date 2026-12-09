import type { PairingEntry, SkillTag } from '../types/swarmpair';
import { MODEL_BY_ID } from './models';
import { buildPairingConfigs } from '../lib/economics';

interface SeedPairingInput {
  orchestratorId: string;
  subAgentId: string;
  primaryRole: string;
  harnesses: string[];
  underratedSkills: [string, string, string];
  overratedSkills: [string, string, string];
  recommendedHelperEffort?: string;
  effortGuidance?: string;
}

function makeSkillTags(
  pairingId: string,
  prefix: 'u' | 'o',
  labels: [string, string, string],
): SkillTag[] {
  return labels.map((label, index) => ({
    id: `${pairingId}__${prefix}-${index + 1}`,
    label,
    votes: 0,
  }));
}

function createSeededPairing(input: SeedPairingInput): PairingEntry {
  const orchestrator = MODEL_BY_ID[input.orchestratorId];
  const subAgent = MODEL_BY_ID[input.subAgentId];

  if (!orchestrator || !subAgent) {
    throw new Error(
      `Invalid seeded pairing reference: ${input.orchestratorId} + ${input.subAgentId}`,
    );
  }

  const id = `${input.orchestratorId}__${input.subAgentId}`;
  const underratedSkills = makeSkillTags(id, 'u', input.underratedSkills);
  const overratedSkills = makeSkillTags(id, 'o', input.overratedSkills);

  return {
    id,
    orchestratorId: input.orchestratorId,
    subAgentId: input.subAgentId,
    primaryRole: input.primaryRole,
    harnesses: input.harnesses,
    whyDevsPair: input.underratedSkills[0],
    watchOutFor: input.overratedSkills[0],
    tradeOffSummary: `${input.underratedSkills[0]}. Watch out for: ${input.overratedSkills[0]}.`,
    recommendedHelperEffort: input.recommendedHelperEffort,
    effortGuidance: input.effortGuidance,
    underratedSkills,
    overratedSkills,
    status: 'seeded_draft',
    votes: 0,
    citations: [],
    configs: buildPairingConfigs(orchestrator, subAgent, input.primaryRole),
  };
}

// =========================================================================
// Shared Universal Plain-English Profiles (Grounded in Dec 2026 Reality)
// =========================================================================

const MUSE_EMBER_SKILLS = {
  underrated: [
    'Batch edits with a clear specification',
    'Editing tables and long files in batches',
    'Repeated passes over a shared source file',
  ] as [string, string, string],
  overrated: [
    'Fact recall on open-ended topics without source files',
    'Unguided multi-hour plans without a Main AI check',
    'Expecting free promo access after Dec 15, 2026',
  ] as [string, string, string],
};

const DEEPSEEK_1017_SKILLS = {
  underrated: [
    'Applying the same correction to many files',
    'Dialing thinking off for instant sweeps, or Max for tough loops',
    'Best raw output-per-dollar on clear checklists',
  ] as [string, string, string],
  overrated: [
    'Figuring out vague instructions without exact file targets',
    'Long-winded responses when left on Max for tiny edits',
    'Self-correcting once stuck in the wrong approach',
  ] as [string, string, string],
};

const HAIKU_55_SKILLS = {
  underrated: [
    'Snappy multi-step tool use inside Anthropic workflows',
    'Clean structured sorting, extraction & quick lookups',
    'Using the same instructions across Claude workers',
  ] as [string, string, string],
  overrated: [
    'Long conversations over 100K tokens (price jumps 5×)',
    'Heavy deep-thinking work better left to Sonnet or Opus',
    'Beating Muse Ember 1.1 on raw budget efficiency',
  ] as [string, string, string],
};

const STEP_5_SKILLS = {
  underrated: [
    'Using a shared project brief for several changes',
    'Balanced everyday building at a fraction of flagship cost',
    'Strong follow-through on detailed multi-step briefs',
  ] as [string, string, string],
  overrated: [
    'Budget savings on massive high-retry bulk loops',
    'Running on Max effort (noticeable wait-time jump)',
    'Tiny one-line tweaks where a Flash helper is faster',
  ] as [string, string, string],
};

const MINIMAX_M4_SKILLS = {
  underrated: [
    'Multi-step implementation under a detailed brief',
    'Handling tough multi-part builds with minimal hand-holding',
    'Working through longer implementation briefs',
  ] as [string, string, string],
  overrated: [
    'Instant latency on trivial formatting or quick lookups',
    'Penny-pinching on thousands of mechanical edits',
    'Replacing a top flagship on fuzzy strategic choices',
  ] as [string, string, string],
};

const GLM_53_FLASH_SKILLS = {
  underrated: [
    'Reliable everyday workhorse for high-volume drafts',
    'Steady performance across long repetitive sessions',
    'Low flat cost for routine summaries & cleanup',
  ] as [string, string, string],
  overrated: [
    'Raw response speed (noticeably slower at Max effort)',
    'Tricky edge-case logic or delicate reviews',
    'Out-reasoning Muse Ember 1.1 on tough checklists',
  ] as [string, string, string],
};

const MINIMAX_M31_FLASH_SKILLS = {
  underrated: [
    'Fast, crisp structured output for bulk checklists',
    'Great balance of speed & low cost on clear briefs',
    'Smooth daily driver for routine drafts & scans',
  ] as [string, string, string],
  overrated: [
    'Complex multi-file decisions without clear guardrails',
    'Catching subtle mistakes in messy existing work',
    'Matching MiniMax-M4 on deep technical reasoning',
  ] as [string, string, string],
};

const MIMO_V26_PRO_SKILLS = {
  underrated: [
    'Ultra-cheap repeat reads ($0.0036 cached) in long chats',
    'Surprisingly sharp accuracy for low per-task spend',
    'Strong value for steady background helper runs',
  ] as [string, string, string],
  overrated: [
    'Interactive back-and-forth speed (slower token stream)',
    'Quick real-time edits where 200+ tok/s helpers shine',
    'Handling ambiguous requests without clear steps',
  ] as [string, string, string],
};

const QWEN4_35B_SKILLS = {
  underrated: [
    'High-volume tagging and extraction',
    'Bulk translation, tagging & template sweeps in seconds',
    'Open-weight flexibility for local or private hosting',
  ] as [string, string, string],
  overrated: [
    'Multi-step problem solving without a tight plan',
    'Writing nuanced, high-stakes original work alone',
    'Untangling messy or contradictory instructions',
  ] as [string, string, string],
};

const SONNET_55_SKILLS = {
  underrated: [
    'Following strict style guides & rules without drifting',
    'Handling complex multi-document edits cleanly',
    'Applying an existing Claude project brief',
  ] as [string, string, string],
  overrated: [
    'Budget savings on heavy repetitive work (still pricey)',
    'Over-complicating tiny, straightforward tasks',
    'Adding extra polish or structure you did not ask for',
  ] as [string, string, string],
};

const OPUS_55_AS_HELPER_SKILLS = {
  underrated: [
    'Carrying out Fable 5.2 blueprints at half the token cost',
    'Following a Fable plan in the same toolchain',
    'Solving tough implementation steps without escalating',
  ] as [string, string, string],
  overrated: [
    'Deep cost cuts on repetitive bulk work (still $4/$20)',
    'Simple file lookup or quick formatting tasks',
    'High-volume trial-and-error loops where Flash saves 80%+',
  ] as [string, string, string],
};

const HYDROGEN_SKILLS = {
  underrated: [
    'Digesting massive folders & long briefs in one go',
    'Executing detailed multi-step plans at half the cost',
    'Short follow-up edits at low effort',
  ] as [string, string, string],
  overrated: [
    'Saving money on dozens of quick trial-and-error retries',
    'Being too wordy on tiny one-line edits',
    'Rewriting surrounding sections that were already fine',
  ] as [string, string, string],
};

const GEMINI_38_FLASH_SKILLS = {
  underrated: [
    'Scanning huge files & finding exact answers in seconds',
    'Rapid back-and-forth layout & design iterations',
    'Summarizing massive messy notes accurately',
  ] as [string, string, string],
  overrated: [
    'Deep strategic decisions or high-stakes reviews',
    'Big open-ended rewrites without a clear checklist',
    'Long-term price stability (promo ends Dec 31, 2026)',
  ] as [string, string, string],
};

const GPT6_SOL_AS_HELPER_SKILLS = {
  underrated: [
    'Carrying out tough Astra blueprints with high accuracy',
    'Following multi-step tool workflows with minimal supervision',
    'Finishing complete end-to-end tasks reliably',
  ] as [string, string, string],
  overrated: [
    'Overkill for simple searching, sorting, or quick drafts',
    'Slower feedback loops than Flash-tier helpers',
    'Budget efficiency on high-volume trial-and-error work',
  ] as [string, string, string],
};

const GPT6_LUNA_SKILLS = {
  underrated: [
    'Short, low-effort tasks on the OpenAI API',
    'Single OpenAI billing key for instant cleanup & sorting',
    'Formatting, summaries and checklist generation',
  ] as [string, string, string],
  overrated: [
    'Out-reasoned by Muse Ember 1.1 & Haiku 5.5 at similar cost',
    'Building complex multi-part projects end to end',
    'Understanding messy files with missing context',
  ] as [string, string, string],
};

const RAW_SEEDED_PAIRINGS: SeedPairingInput[] = [
  // =========================================================================
  // 1. Claude Opus 5.5 (Default — 6 Worldwide Helpers)
  // =========================================================================
  {
    orchestratorId: 'claude-opus-5.5',
    subAgentId: 'muse-ember-1.1',
    primaryRole: 'Apply the same edit across a batch of files.',
    harnesses: ['OpenCode', 'Roo / Cline', 'Antigravity'],
    underratedSkills: MUSE_EMBER_SKILLS.underrated,
    overratedSkills: MUSE_EMBER_SKILLS.overrated,
    recommendedHelperEffort: 'Max',
    effortGuidance:
      'Keep Opus 5.5 on Medium–High for the plan and run Muse Ember 1.1 at Max effort—check the first edited file before applying the rest of the batch.',
  },
  {
    orchestratorId: 'claude-opus-5.5',
    subAgentId: 'claude-haiku-5.5',
    primaryRole: 'Look up definitions and return structured results.',
    harnesses: ['Claude Code', 'OpenCode'],
    underratedSkills: HAIKU_55_SKILLS.underrated,
    overratedSkills: HAIKU_55_SKILLS.overrated,
    recommendedHelperEffort: 'Medium – High',
    effortGuidance:
      'Run Opus 5.5 at Medium–High and Haiku 5.5 at Medium (or High for multi-step tools). Keep Haiku prompts under 100K tokens so pricing stays on the $0.10/$0.50 base tier.',
  },
  {
    orchestratorId: 'claude-opus-5.5',
    subAgentId: 'deepseek-v4.1-flash-1017',
    primaryRole: 'Draft repeated changes from an approved checklist.',
    harnesses: ['OpenCode', 'Roo / Cline', 'Claude Code'],
    underratedSkills: DEEPSEEK_1017_SKILLS.underrated,
    overratedSkills: DEEPSEEK_1017_SKILLS.overrated,
    recommendedHelperEffort: 'High (or Off)',
    effortGuidance:
      'Let Opus 5.5 plan at High effort, then run DeepSeek V4.1 Flash 1017 at High–Max for tough fix loops—or dial thinking Off for instant bulk formatting.',
  },
  {
    orchestratorId: 'claude-opus-5.5',
    subAgentId: 'glm-5.3-flash',
    primaryRole: 'Turn source notes into first drafts and summaries.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: GLM_53_FLASH_SKILLS.underrated,
    overratedSkills: GLM_53_FLASH_SKILLS.overrated,
    recommendedHelperEffort: 'Medium',
    effortGuidance:
      'Pair Opus 5.5 at Medium–High with GLM 5.3 Flash at Medium effort so routine drafting stays steady without Max-effort slowdowns.',
  },
  {
    orchestratorId: 'claude-opus-5.5',
    subAgentId: 'step-5',
    primaryRole: 'Implement a change across several related files.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: STEP_5_SKILLS.underrated,
    overratedSkills: STEP_5_SKILLS.overrated,
    recommendedHelperEffort: 'High',
    effortGuidance:
      'Use Opus 5.5 at Medium–High for architecture, then run Step 5 at High (or Xhigh for massive multi-file tasks) while avoiding Max.',
  },
  {
    orchestratorId: 'claude-opus-5.5',
    subAgentId: 'claude-sonnet-5.5',
    primaryRole: 'Apply a style guide consistently across a document set.',
    harnesses: ['Claude Code', 'OpenCode'],
    underratedSkills: SONNET_55_SKILLS.underrated,
    overratedSkills: SONNET_55_SKILLS.overrated,
    recommendedHelperEffort: 'Medium',
    effortGuidance:
      'Keep Opus 5.5 at High for blueprints and Sonnet 5.5 at Medium for clean execution. If Sonnet needs Max to finish a step, hand that piece back to Opus.',
  },

  // =========================================================================
  // 2. Claude Fable 5.2 (#1 Intelligence — 6 Worldwide Helpers)
  // =========================================================================
  {
    orchestratorId: 'claude-fable-5.2',
    subAgentId: 'muse-ember-1.1',
    primaryRole: 'Work through the individual edits in a larger plan.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: MUSE_EMBER_SKILLS.underrated,
    overratedSkills: MUSE_EMBER_SKILLS.overrated,
    recommendedHelperEffort: 'Max',
    effortGuidance:
      'Run Fable 5.2 at Medium for the master plan, then let Muse Ember 1.1 run at Max effort to execute well-scoped steps at roughly 80% lower cost.',
  },
  {
    orchestratorId: 'claude-fable-5.2',
    subAgentId: 'claude-haiku-5.5',
    primaryRole: 'Classify incoming requests and route simple tool calls.',
    harnesses: ['Claude Code', 'OpenCode'],
    underratedSkills: HAIKU_55_SKILLS.underrated,
    overratedSkills: HAIKU_55_SKILLS.overrated,
    recommendedHelperEffort: 'Medium – High',
    effortGuidance:
      'Use Fable 5.2 at Medium for planning and Haiku 5.5 at Medium–High for crisp sub-100K lookups and fast tool steps inside Claude Code.',
  },
  {
    orchestratorId: 'claude-fable-5.2',
    subAgentId: 'deepseek-v4.1-flash-1017',
    primaryRole: 'Repeat a reviewed change across files and fixtures.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: DEEPSEEK_1017_SKILLS.underrated,
    overratedSkills: DEEPSEEK_1017_SKILLS.overrated,
    recommendedHelperEffort: 'High – Max',
    effortGuidance:
      'Fable 5.2 at Medium writes exact blueprints; DeepSeek V4.1 Flash 1017 at High–Max grinds through repetitive fixes for a tiny fraction of Fable token cost.',
  },
  {
    orchestratorId: 'claude-fable-5.2',
    subAgentId: 'minimax-m4',
    primaryRole: 'Implement a technical step with several dependencies.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: MINIMAX_M4_SKILLS.underrated,
    overratedSkills: MINIMAX_M4_SKILLS.overrated,
    recommendedHelperEffort: 'High',
    effortGuidance:
      'Pair Fable 5.2 (Medium) with MiniMax-M4 (High) when sub-tasks are too demanding for tiny Flash models but still need major savings.',
  },
  {
    orchestratorId: 'claude-fable-5.2',
    subAgentId: 'step-5',
    primaryRole: 'Carry a checklist across a long project brief.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: STEP_5_SKILLS.underrated,
    overratedSkills: STEP_5_SKILLS.overrated,
    recommendedHelperEffort: 'High – Xhigh',
    effortGuidance:
      'Use Fable 5.2 at Medium for key decisions and Step 5 at High–Xhigh to carry out wide multi-file updates consistently.',
  },
  {
    orchestratorId: 'claude-fable-5.2',
    subAgentId: 'claude-opus-5.5',
    primaryRole: 'Carry out a complex part of a Fable plan in Claude.',
    harnesses: ['Claude Code', 'OpenCode'],
    underratedSkills: OPUS_55_AS_HELPER_SKILLS.underrated,
    overratedSkills: OPUS_55_AS_HELPER_SKILLS.overrated,
    recommendedHelperEffort: 'Medium',
    effortGuidance:
      'Reserve Fable 5.2 (Medium–High) strictly for hard blueprints and reviews while Opus 5.5 (Medium) handles day-to-day building at half the rate.',
  },

  // =========================================================================
  // 3. Gemini 4 Neon (#1 Coding Agent Index — 6 Worldwide Helpers)
  // =========================================================================
  {
    orchestratorId: 'gemini-4-neon',
    subAgentId: 'muse-ember-1.1',
    primaryRole: 'Draft revisions from a list of review comments.',
    harnesses: ['OpenCode', 'Antigravity', 'Roo / Cline'],
    underratedSkills: MUSE_EMBER_SKILLS.underrated,
    overratedSkills: MUSE_EMBER_SKILLS.overrated,
    recommendedHelperEffort: 'Max',
    effortGuidance:
      'Let Gemini 4 Neon plan at High–Xhigh across large folders, then hand bounded steps to Muse Ember 1.1 at Max effort for bounded edits.',
  },
  {
    orchestratorId: 'gemini-4-neon',
    subAgentId: 'qwen4-35b-a3b',
    primaryRole: 'Tag records and fill structured templates.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: QWEN4_35B_SKILLS.underrated,
    overratedSkills: QWEN4_35B_SKILLS.overrated,
    recommendedHelperEffort: 'High',
    effortGuidance:
      'Pair Gemini 4 Neon (High) with Qwen4 35B A3B (High) to breeze through translations, sorting, and repetitive templates at $0.06 input rates.',
  },
  {
    orchestratorId: 'gemini-4-neon',
    subAgentId: 'deepseek-v4.1-flash-1017',
    primaryRole: 'Produce first-pass fixes for a queue of similar issues.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: DEEPSEEK_1017_SKILLS.underrated,
    overratedSkills: DEEPSEEK_1017_SKILLS.overrated,
    recommendedHelperEffort: 'High (or Off)',
    effortGuidance:
      'Use Gemini 4 Neon at High–Xhigh to pinpoint exact targets, then run DeepSeek V4.1 Flash 1017 at High for bulk edits or Off for instant sweeps.',
  },
  {
    orchestratorId: 'gemini-4-neon',
    subAgentId: 'minimax-m3.1-flash',
    primaryRole: 'Convert notes into checklists and structured drafts.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: MINIMAX_M31_FLASH_SKILLS.underrated,
    overratedSkills: MINIMAX_M31_FLASH_SKILLS.overrated,
    recommendedHelperEffort: 'Medium',
    effortGuidance:
      'Run Gemini 4 Neon at High for specs and MiniMax-M3.1-Flash at Medium for quick, tidy execution on repetitive checklists.',
  },
  {
    orchestratorId: 'gemini-4-neon',
    subAgentId: 'gemini-3.8-flash',
    primaryRole: 'Scan mixed text and images for specific details.',
    harnesses: ['Antigravity', 'OpenCode', 'Roo / Cline'],
    underratedSkills: GEMINI_38_FLASH_SKILLS.underrated,
    overratedSkills: GEMINI_38_FLASH_SKILLS.overrated,
    recommendedHelperEffort: 'Low – Medium',
    effortGuidance:
      'Keep Gemini 4 Neon on High–Xhigh for planning and Gemini 3.8 Flash on Low–Medium for fast search sweeps while promo pricing runs through Dec 31.',
  },
  {
    orchestratorId: 'gemini-4-neon',
    subAgentId: 'gemini-4-hydrogen',
    primaryRole: 'Apply a Neon plan across long Google-native documents.',
    harnesses: ['Antigravity', 'OpenCode', 'Roo / Cline'],
    underratedSkills: HYDROGEN_SKILLS.underrated,
    overratedSkills: HYDROGEN_SKILLS.overrated,
    recommendedHelperEffort: 'Low – Medium',
    effortGuidance:
      'Keep everything on one Google key: Neon plans at High–Xhigh while Hydrogen executes at Low for instant speed or Medium for multi-file edits.',
  },

  // =========================================================================
  // 4. GPT-6.2 Astra (Deep Reasoning — 6 Worldwide Helpers)
  // =========================================================================
  {
    orchestratorId: 'gpt-6.2-astra',
    subAgentId: 'muse-ember-1.1',
    primaryRole: 'Process bounded edits after Astra sets acceptance criteria.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: MUSE_EMBER_SKILLS.underrated,
    overratedSkills: MUSE_EMBER_SKILLS.overrated,
    recommendedHelperEffort: 'Max',
    effortGuidance:
      'Astra at High–Xhigh nails the tough spec; Muse Ember 1.1 at Max executes clean parts roughly 5× cheaper and almost 9× faster.',
  },
  {
    orchestratorId: 'gpt-6.2-astra',
    subAgentId: 'deepseek-v4.1-flash-1017',
    primaryRole: 'Draft repetitive patches and their test cases.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: DEEPSEEK_1017_SKILLS.underrated,
    overratedSkills: DEEPSEEK_1017_SKILLS.overrated,
    recommendedHelperEffort: 'High – Max',
    effortGuidance:
      'Let Astra reason through hard design at High effort, then offload high-volume test and fix loops to DeepSeek V4.1 Flash 1017 at High–Max.',
  },
  {
    orchestratorId: 'gpt-6.2-astra',
    subAgentId: 'mimo-v2.6-pro',
    primaryRole: 'Revisit long, shared context across repeated requests.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: MIMO_V26_PRO_SKILLS.underrated,
    overratedSkills: MIMO_V26_PRO_SKILLS.overrated,
    recommendedHelperEffort: 'Medium',
    effortGuidance:
      'Pair Astra (High) with MiMo-V2.6-Pro (Medium) for long background sessions where $0.0036 cached reads keep total spend tiny.',
  },
  {
    orchestratorId: 'gpt-6.2-astra',
    subAgentId: 'minimax-m4',
    primaryRole: 'Implement technical changes with several constraints.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: MINIMAX_M4_SKILLS.underrated,
    overratedSkills: MINIMAX_M4_SKILLS.overrated,
    recommendedHelperEffort: 'High',
    effortGuidance:
      'Use Astra (High) for tricky root-cause plans and MiniMax-M4 (High) to carry out demanding builds at a fraction of Astra pricing.',
  },
  {
    orchestratorId: 'gpt-6.2-astra',
    subAgentId: 'step-5',
    primaryRole: 'Follow a multi-file brief and report checks per file.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: STEP_5_SKILLS.underrated,
    overratedSkills: STEP_5_SKILLS.overrated,
    recommendedHelperEffort: 'High – Xhigh',
    effortGuidance:
      'Run Astra at High for architecture and Step 5 at High (or Xhigh for large folders) for steady, accurate multi-file delivery.',
  },
  {
    orchestratorId: 'gpt-6.2-astra',
    subAgentId: 'gpt-6.2-sol',
    primaryRole: 'Complete a complex implementation step in the OpenAI stack.',
    harnesses: ['Codex CLI', 'OpenCode'],
    underratedSkills: GPT6_SOL_AS_HELPER_SKILLS.underrated,
    overratedSkills: GPT6_SOL_AS_HELPER_SKILLS.overrated,
    recommendedHelperEffort: 'Medium – High',
    effortGuidance:
      'Run Astra at High–Xhigh strictly for hard specs and let Sol execute at Medium–High inside Codex CLI at 75% lower model rate.',
  },

  // =========================================================================
  // 5. GPT-6.2 Sol (Ultra-Efficient Flagship — 6 Worldwide Helpers)
  // =========================================================================
  {
    orchestratorId: 'gpt-6.2-sol',
    subAgentId: 'muse-ember-1.1',
    primaryRole: 'Apply repeated edits to a batch of long documents.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: MUSE_EMBER_SKILLS.underrated,
    overratedSkills: MUSE_EMBER_SKILLS.overrated,
    recommendedHelperEffort: 'Max',
    effortGuidance:
      'Pair Sol at Medium–High with Muse Ember 1.1 at Max effort for 342 tok/s speed and much sharper reasoning than older budget helpers.',
  },
  {
    orchestratorId: 'gpt-6.2-sol',
    subAgentId: 'qwen4-35b-a3b',
    primaryRole: 'Format a large set of records against one template.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: QWEN4_35B_SKILLS.underrated,
    overratedSkills: QWEN4_35B_SKILLS.overrated,
    recommendedHelperEffort: 'High',
    effortGuidance:
      'Run Sol at Medium for planning and Qwen4 35B A3B at High for rapid translations, file sorting, and bulk formatting.',
  },
  {
    orchestratorId: 'gpt-6.2-sol',
    subAgentId: 'gpt-6-luna',
    primaryRole: 'Sort and clean short inputs with one OpenAI account.',
    harnesses: ['Codex CLI', 'OpenCode'],
    underratedSkills: GPT6_LUNA_SKILLS.underrated,
    overratedSkills: GPT6_LUNA_SKILLS.overrated,
    recommendedHelperEffort: 'Low',
    effortGuidance:
      'Keep Luna strictly on Low effort (fastest task turnaround on Artificial Analysis) for quick single-key cleanup; switch to Ember 1.1 or Flash 1017 for harder work.',
  },
  {
    orchestratorId: 'gpt-6.2-sol',
    subAgentId: 'glm-5.3-flash',
    primaryRole: 'Turn outlines into routine first drafts.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: GLM_53_FLASH_SKILLS.underrated,
    overratedSkills: GLM_53_FLASH_SKILLS.overrated,
    recommendedHelperEffort: 'Medium',
    effortGuidance:
      'Use Sol at Medium–High for direction and GLM 5.3 Flash at Medium for predictable, low-cost bulk drafting.',
  },
  {
    orchestratorId: 'gpt-6.2-sol',
    subAgentId: 'deepseek-v4.1-flash-1017',
    primaryRole: 'Apply a checklist to repetitive fixes.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: DEEPSEEK_1017_SKILLS.underrated,
    overratedSkills: DEEPSEEK_1017_SKILLS.overrated,
    recommendedHelperEffort: 'High (or Off)',
    effortGuidance:
      'Sol plans at Medium–High; DeepSeek V4.1 Flash 1017 handles repetitive fix loops at High effort or instant cleanup with thinking Off.',
  },
  {
    orchestratorId: 'gpt-6.2-sol',
    subAgentId: 'mimo-v2.6-pro',
    primaryRole: 'Run repeated passes over a shared document set.',
    harnesses: ['OpenCode', 'Roo / Cline'],
    underratedSkills: MIMO_V26_PRO_SKILLS.underrated,
    overratedSkills: MIMO_V26_PRO_SKILLS.overrated,
    recommendedHelperEffort: 'Medium',
    effortGuidance:
      'Pair Sol (Medium) with MiMo-V2.6-Pro (Medium) when your helper repeatedly rereads the same large documents or folders.',
  },
];

export const SEEDED_PAIRINGS: PairingEntry[] = RAW_SEEDED_PAIRINGS.map(
  createSeededPairing,
);
