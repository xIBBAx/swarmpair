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
    'Applies one clear instruction across a batch of files',
    'Keeps rows consistent when editing large tables',
    'Can reuse the same source for several passes',
  ] as [string, string, string],
  overrated: [
    'Give it sources for any facts it needs to cite',
    'Check one sample before sending a whole batch',
    'Double-check the price when introductory offers end',
  ] as [string, string, string],
};

const DEEPSEEK_1017_SKILLS = {
  underrated: [
    'Applies the same correction to many files',
    'Works quickly through small formatting changes',
    'Keeps a long checklist inexpensive to run',
  ] as [string, string, string],
  overrated: [
    'Name the files and spell out what to change',
    'High effort can add a long explanation to a small edit',
    'Step in if it repeats an unsuccessful fix',
  ] as [string, string, string],
};

const HAIKU_55_SKILLS = {
  underrated: [
    'Quickly looks up facts in files you supply',
    'Sorts requests into clearly named groups',
    'Follows familiar instructions across Claude tools',
  ] as [string, string, string],
  overrated: [
    'Very long conversations can move into a higher price tier',
    'Hand difficult judgment calls back to the planner',
    'Check the cost before using it for a large batch',
  ] as [string, string, string],
};

const STEP_5_SKILLS = {
  underrated: [
    'Follows one brief across several related changes',
    'Keeps everyday project edits affordable',
    'Checks off a detailed plan one step at a time',
  ] as [string, string, string],
  overrated: [
    'Repeated retries on a big job can add up',
    'Its highest thinking setting adds waiting time',
    'A short lookup can take longer than you expect',
  ] as [string, string, string],
};

const MINIMAX_M4_SKILLS = {
  underrated: [
    'Works through steps that depend on each other',
    'Carries several requirements through the same edit',
    'Can finish a detailed brief without frequent prompts',
  ] as [string, string, string],
  overrated: [
    'Small lookups can take time',
    'Check the price before sending thousands of simple edits',
    'Give it direction when the goal is still open',
  ] as [string, string, string],
};

const GLM_53_FLASH_SKILLS = {
  underrated: [
    'Turns a pile of notes into consistent first drafts',
    'Keeps a steady style across batches',
    'Makes routine summaries inexpensive to repeat',
  ] as [string, string, string],
  overrated: [
    'The highest effort setting takes longer',
    'Review unusual cases and sensitive wording',
    'Break difficult decisions into smaller steps',
  ] as [string, string, string],
};

const MINIMAX_M31_FLASH_SKILLS = {
  underrated: [
    'Turns notes into tidy checklists quickly',
    'Keeps clearly described jobs inexpensive',
    'Produces usable first drafts from short briefs',
  ] as [string, string, string],
  overrated: [
    'Spell out how changes across files fit together',
    'Check subtle mistakes in the source material',
    'Send open-ended decisions back to the planner',
  ] as [string, string, string],
};

const MIMO_V26_PRO_SKILLS = {
  underrated: [
    'Keeps repeat reads of the same material inexpensive',
    'Reuses the background for follow-up questions',
    'Works well on reviews that can run in the background',
  ] as [string, string, string],
  overrated: [
    'Text arrives slowly during a live conversation',
    'Allow extra time for interactive edits',
    'Explain the result you want before a long pass',
  ] as [string, string, string],
};

const QWEN4_35B_SKILLS = {
  underrated: [
    'Tags and sorts many records using the same rules',
    'Can fill out the same template in several languages',
    'Its downloadable weights allow private hosting',
  ] as [string, string, string],
  overrated: [
    'Set out the steps for jobs with several parts',
    'Review important original writing yourself',
    'Resolve contradictory instructions first',
  ] as [string, string, string],
};

const SONNET_55_SKILLS = {
  underrated: [
    'Keeps a style guide consistent across documents',
    'Handles edits that touch several related files',
    'Reuses the brief from an existing Claude project',
  ] as [string, string, string],
  overrated: [
    'Repetitive edits can still cost quite a bit',
    'Keep small assignments narrow',
    'Review extra polish beyond the original request',
  ] as [string, string, string],
};

const OPUS_55_AS_HELPER_SKILLS = {
  underrated: [
    'Handles demanding steps from a Fable plan',
    'Works from the same brief inside Claude',
    'Carries complicated changes through to review',
  ] as [string, string, string],
  overrated: [
    'Simple edits still use a relatively expensive model',
    'Give quick lookups to a lighter helper',
    'Frequent retries can erase part of the savings',
  ] as [string, string, string],
};

const HYDROGEN_SKILLS = {
  underrated: [
    'Reads a large folder against one shared brief',
    'Carries a detailed plan across related documents',
    'Handles short follow-up edits at low effort',
  ] as [string, string, string],
  overrated: [
    'Repeated attempts can add up',
    'Ask for a short answer on one-line edits',
    'Check that surrounding sections stayed intact',
  ] as [string, string, string],
};

const GEMINI_38_FLASH_SKILLS = {
  underrated: [
    'Finds requested details in long documents and images',
    'Turns around small layout adjustments quickly',
    'Summarizes groups of related notes',
  ] as [string, string, string],
  overrated: [
    'Review conclusions that need judgment',
    'Give large rewrites a checklist',
    'Check current pricing after the introductory offer',
  ] as [string, string, string],
};

const GPT6_SOL_AS_HELPER_SKILLS = {
  underrated: [
    'Carries demanding parts of an Astra plan through to review',
    'Follows instructions across several tools',
    'Completes a multi-step task from a clear brief',
  ] as [string, string, string],
  overrated: [
    'A smaller helper can handle basic sorting',
    'Allow extra time between revisions',
    'Several attempts can make a large batch expensive',
  ] as [string, string, string],
};

const GPT6_LUNA_SKILLS = {
  underrated: [
    'Quickly sorts short items into named groups',
    'Works with an existing OpenAI account',
    'Turns small inputs into summaries and checklists',
  ] as [string, string, string],
  overrated: [
    'Give difficult decisions to the main AI',
    'Split a large project into smaller jobs',
    'Supply missing background before sending messy files',
  ] as [string, string, string],
};

const RAW_SEEDED_PAIRINGS: SeedPairingInput[] = [
  // =========================================================================
  // 1. Claude Opus 5.5 (Default — 6 Worldwide Helpers)
  // =========================================================================
  {
    orchestratorId: 'claude-opus-5.5',
    subAgentId: 'muse-ember-1.1',
    primaryRole: 'Apply your approved edits across a batch of documents or code files.',
    harnesses: ['OpenCode', 'Cline', 'Antigravity'],
    underratedSkills: MUSE_EMBER_SKILLS.underrated,
    overratedSkills: MUSE_EMBER_SKILLS.overrated,
    recommendedHelperEffort: 'Max',
    effortGuidance:
      'Keep Opus 5.5 on Medium–High for the plan and run Muse Ember 1.1 at Max effort—check the first edited file before applying the rest of the batch.',
  },
  {
    orchestratorId: 'claude-opus-5.5',
    subAgentId: 'claude-haiku-5.5',
    primaryRole: 'Look up definitions and organize the answers in a table.',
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
    primaryRole: 'Work through the same checklist across drafts or project files.',
    harnesses: ['OpenCode', 'Cline', 'Claude Code'],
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
    harnesses: ['OpenCode', 'Cline'],
    underratedSkills: GLM_53_FLASH_SKILLS.underrated,
    overratedSkills: GLM_53_FLASH_SKILLS.overrated,
    recommendedHelperEffort: 'Medium',
    effortGuidance:
      'Pair Opus 5.5 at Medium–High with GLM 5.3 Flash at Medium effort so routine drafting stays steady without Max-effort slowdowns.',
  },
  {
    orchestratorId: 'claude-opus-5.5',
    subAgentId: 'step-5',
    primaryRole: 'Carry one agreed change through several related files.',
    harnesses: ['OpenCode', 'Cline'],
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
    harnesses: ['OpenCode', 'Cline'],
    underratedSkills: MUSE_EMBER_SKILLS.underrated,
    overratedSkills: MUSE_EMBER_SKILLS.overrated,
    recommendedHelperEffort: 'Max',
    effortGuidance:
      'Run Fable 5.2 at Medium for the master plan, then let Muse Ember 1.1 run at Max effort to execute well-scoped steps at roughly 80% lower cost.',
  },
  {
    orchestratorId: 'claude-fable-5.2',
    subAgentId: 'claude-haiku-5.5',
    primaryRole: 'Sort incoming requests and send each to the right place.',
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
    primaryRole: 'Repeat an approved change across files and examples.',
    harnesses: ['OpenCode', 'Cline'],
    underratedSkills: DEEPSEEK_1017_SKILLS.underrated,
    overratedSkills: DEEPSEEK_1017_SKILLS.overrated,
    recommendedHelperEffort: 'High – Max',
    effortGuidance:
      'Fable 5.2 at Medium writes exact blueprints; DeepSeek V4.1 Flash 1017 at High–Max grinds through repetitive fixes for a tiny fraction of Fable token cost.',
  },
  {
    orchestratorId: 'claude-fable-5.2',
    subAgentId: 'minimax-m4',
    primaryRole: 'Carry out a step that depends on several earlier decisions.',
    harnesses: ['OpenCode', 'Cline'],
    underratedSkills: MINIMAX_M4_SKILLS.underrated,
    overratedSkills: MINIMAX_M4_SKILLS.overrated,
    recommendedHelperEffort: 'High',
    effortGuidance:
      'Pair Fable 5.2 (Medium) with MiniMax-M4 (High) when sub-tasks are too demanding for tiny Flash models but still need major savings.',
  },
  {
    orchestratorId: 'claude-fable-5.2',
    subAgentId: 'step-5',
    primaryRole: 'Follow a checklist across a long project brief.',
    harnesses: ['OpenCode', 'Cline'],
    underratedSkills: STEP_5_SKILLS.underrated,
    overratedSkills: STEP_5_SKILLS.overrated,
    recommendedHelperEffort: 'High – Xhigh',
    effortGuidance:
      'Use Fable 5.2 at Medium for key decisions and Step 5 at High–Xhigh to carry out wide multi-file updates consistently.',
  },
  {
    orchestratorId: 'claude-fable-5.2',
    subAgentId: 'claude-opus-5.5',
    primaryRole: 'Take on the trickiest piece of a plan that Fable has outlined.',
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
    primaryRole: 'Revise drafts using a list of review comments.',
    harnesses: ['OpenCode', 'Antigravity', 'Cline'],
    underratedSkills: MUSE_EMBER_SKILLS.underrated,
    overratedSkills: MUSE_EMBER_SKILLS.overrated,
    recommendedHelperEffort: 'Max',
    effortGuidance:
      'Let Gemini 4 Neon plan at High–Xhigh across large folders, then hand bounded steps to Muse Ember 1.1 at Max effort for bounded edits.',
  },
  {
    orchestratorId: 'gemini-4-neon',
    subAgentId: 'qwen4-35b-a3b',
    primaryRole: 'Label records and fill out a shared template.',
    harnesses: ['OpenCode', 'Cline'],
    underratedSkills: QWEN4_35B_SKILLS.underrated,
    overratedSkills: QWEN4_35B_SKILLS.overrated,
    recommendedHelperEffort: 'High',
    effortGuidance:
      'Pair Gemini 4 Neon (High) with Qwen4 35B A3B (High) to breeze through translations, sorting, and repetitive templates at $0.06 input rates.',
  },
  {
    orchestratorId: 'gemini-4-neon',
    subAgentId: 'deepseek-v4.1-flash-1017',
    primaryRole: 'Draft fixes for a list of similar problems.',
    harnesses: ['OpenCode', 'Cline'],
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
    harnesses: ['OpenCode', 'Cline'],
    underratedSkills: MINIMAX_M31_FLASH_SKILLS.underrated,
    overratedSkills: MINIMAX_M31_FLASH_SKILLS.overrated,
    recommendedHelperEffort: 'Medium',
    effortGuidance:
      'Run Gemini 4 Neon at High for specs and MiniMax-M3.1-Flash at Medium for quick, tidy execution on repetitive checklists.',
  },
  {
    orchestratorId: 'gemini-4-neon',
    subAgentId: 'gemini-3.8-flash',
    primaryRole: 'Scan text and images for details you want to look up.',
    harnesses: ['Antigravity', 'OpenCode', 'Cline'],
    underratedSkills: GEMINI_38_FLASH_SKILLS.underrated,
    overratedSkills: GEMINI_38_FLASH_SKILLS.overrated,
    recommendedHelperEffort: 'Low – Medium',
    effortGuidance:
      'Keep Gemini 4 Neon on High–Xhigh for planning and Gemini 3.8 Flash on Low–Medium for fast search sweeps while promo pricing runs through Dec 31.',
  },
  {
    orchestratorId: 'gemini-4-neon',
    subAgentId: 'gemini-4-hydrogen',
    primaryRole: 'Carry a plan through a set of long Google documents.',
    harnesses: ['Antigravity', 'OpenCode', 'Cline'],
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
    primaryRole: 'Edit the parts that meet the checklist you agreed with Astra.',
    harnesses: ['OpenCode', 'Cline'],
    underratedSkills: MUSE_EMBER_SKILLS.underrated,
    overratedSkills: MUSE_EMBER_SKILLS.overrated,
    recommendedHelperEffort: 'Max',
    effortGuidance:
      'Astra at High–Xhigh nails the tough spec; Muse Ember 1.1 at Max executes clean parts roughly 5× cheaper and almost 9× faster.',
  },
  {
    orchestratorId: 'gpt-6.2-astra',
    subAgentId: 'deepseek-v4.1-flash-1017',
    primaryRole: 'Draft repeated fixes and examples to check each one.',
    harnesses: ['OpenCode', 'Cline'],
    underratedSkills: DEEPSEEK_1017_SKILLS.underrated,
    overratedSkills: DEEPSEEK_1017_SKILLS.overrated,
    recommendedHelperEffort: 'High – Max',
    effortGuidance:
      'Let Astra reason through hard design at High effort, then offload high-volume test and fix loops to DeepSeek V4.1 Flash 1017 at High–Max.',
  },
  {
    orchestratorId: 'gpt-6.2-astra',
    subAgentId: 'mimo-v2.6-pro',
    primaryRole: 'Answer follow-up questions using the same background files.',
    harnesses: ['OpenCode', 'Cline'],
    underratedSkills: MIMO_V26_PRO_SKILLS.underrated,
    overratedSkills: MIMO_V26_PRO_SKILLS.overrated,
    recommendedHelperEffort: 'Medium',
    effortGuidance:
      'Pair Astra (High) with MiMo-V2.6-Pro (Medium) for long background sessions where $0.0036 cached reads keep total spend tiny.',
  },
  {
    orchestratorId: 'gpt-6.2-astra',
    subAgentId: 'minimax-m4',
    primaryRole: 'Carry several requirements through one set of changes.',
    harnesses: ['OpenCode', 'Cline'],
    underratedSkills: MINIMAX_M4_SKILLS.underrated,
    overratedSkills: MINIMAX_M4_SKILLS.overrated,
    recommendedHelperEffort: 'High',
    effortGuidance:
      'Use Astra (High) for tricky root-cause plans and MiniMax-M4 (High) to carry out demanding builds at a fraction of Astra pricing.',
  },
  {
    orchestratorId: 'gpt-6.2-astra',
    subAgentId: 'step-5',
    primaryRole: 'Check each file against a brief and report what changed.',
    harnesses: ['OpenCode', 'Cline'],
    underratedSkills: STEP_5_SKILLS.underrated,
    overratedSkills: STEP_5_SKILLS.overrated,
    recommendedHelperEffort: 'High – Xhigh',
    effortGuidance:
      'Run Astra at High for architecture and Step 5 at High (or Xhigh for large folders) for steady, accurate multi-file delivery.',
  },
  {
    orchestratorId: 'gpt-6.2-astra',
    subAgentId: 'gpt-6.2-sol',
    primaryRole: 'Build the difficult part of a project from an approved plan.',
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
    harnesses: ['OpenCode', 'Cline'],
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
    harnesses: ['OpenCode', 'Cline'],
    underratedSkills: QWEN4_35B_SKILLS.underrated,
    overratedSkills: QWEN4_35B_SKILLS.overrated,
    recommendedHelperEffort: 'High',
    effortGuidance:
      'Run Sol at Medium for planning and Qwen4 35B A3B at High for rapid translations, file sorting, and bulk formatting.',
  },
  {
    orchestratorId: 'gpt-6.2-sol',
    subAgentId: 'gpt-6-luna',
    primaryRole: 'Sort and tidy short entries using one OpenAI account.',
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
    primaryRole: 'Turn outlines into first drafts you can review.',
    harnesses: ['OpenCode', 'Cline'],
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
    harnesses: ['OpenCode', 'Cline'],
    underratedSkills: DEEPSEEK_1017_SKILLS.underrated,
    overratedSkills: DEEPSEEK_1017_SKILLS.overrated,
    recommendedHelperEffort: 'High (or Off)',
    effortGuidance:
      'Sol plans at Medium–High; DeepSeek V4.1 Flash 1017 handles repetitive fix loops at High effort or instant cleanup with thinking Off.',
  },
  {
    orchestratorId: 'gpt-6.2-sol',
    subAgentId: 'mimo-v2.6-pro',
    primaryRole: 'Read a shared set of documents for several rounds of review.',
    harnesses: ['OpenCode', 'Cline'],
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
