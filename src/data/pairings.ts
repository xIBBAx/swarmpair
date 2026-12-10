import type { EnrichedPairing, ModelSpec, PairingEntry } from '../types/swarmpair';
import type { ReceiptId } from './community';
import { MODEL_BY_ID, unlistedModel } from './models';

export const specialties = [
  'All Specialties',
  'Research & Search',
  'Bulk Edits & Tests',
  'Fast UI & Drafting',
  'Cleanup & Scans',
  'Local / Private',
] as const;
export type Specialty = (typeof specialties)[number];
const [, research, edits, ui, cleanup, local] = specialties;
type Signal = 'Community Favorite' | 'Specialist Pick' | 'Same-Model Swarm' | 'Community Vote Open';
export interface SwarmFit {
  signal: Signal;
  specialty: string;
  jobs: readonly Specialty[];
  scope: string;
  why: string;
  best: string;
  caution: string;
  receipts: readonly ReceiptId[];
  rank: number;
}
interface Role {
  jobs: Specialty[];
  action: string;
  caution: string;
  sources: ReceiptId[];
}
const haiku = 'claude-haiku-5.5',
  sonnet = 'claude-sonnet-5.5',
  opus = 'claude-opus-5.5';
const flash = 'deepseek-v4.1-flash-1017',
  terra = 'gpt-6.1-terra',
  qwen = 'local-qwen4-35b-a3b';
const roles: Record<string, Role> = {
  'gemini-4-hydrogen': {
    jobs: [edits, research],
    action: 'Give each worker a bounded change or a verification pass after planning.',
    caution: 'Check which model inherits the review pass in your Antigravity version.',
    sources: ['neon', 'routing'],
  },
  'gpt-6-luna': {
    jobs: [research, edits],
    action: 'Send separate searches or small implementation jobs to workers with explicit briefs.',
    caution: 'Check that each worker followed its brief, particularly on ambiguous changes.',
    sources: ['codex', 'luna'],
  },
  'gpt-6.2-sol': {
    jobs: [edits],
    action: 'Delegate implementation or a separate code review and collect the changes.',
    caution: 'A large fan-out can use a session allowance quickly.',
    sources: ['astra', 'codex'],
  },
  'gpt-6.2-astra': {
    jobs: [edits],
    action: 'Request a second opinion when a design decision blocks several fixes.',
    caution: 'Give the reviewer the disputed decision and enough evidence to check it.',
    sources: ['codex'],
  },
  [haiku]: {
    jobs: [research, cleanup],
    action: 'Scout separate folders and bring the main model a short list of relevant files.',
    caution: 'Give each scout a file range and ask for paths to support its findings.',
    sources: ['explore', 'roles', 'scout'],
  },
  [sonnet]: {
    jobs: [edits, research],
    action: 'Hand each worker a bounded change and its own tests.',
    caution: 'Two workers editing the same file can undo each other’s work.',
    sources: ['config', 'roles', 'tasks'],
  },
  [flash]: {
    jobs: [edits, cleanup],
    action: 'Split an approved plan into independent edits that can be checked together.',
    caution: 'Run the combined tests after the edits are merged.',
    sources: ['builder', 'config', 'test'],
  },
  'gemini-3.8-flash': {
    jobs: [ui],
    action: 'Draft several versions of a screen or a page, then choose one to refine.',
    caution: 'Compare the drafts on an actual screen and check keyboard interaction.',
    sources: ['ui'],
  },
  [qwen]: {
    jobs: [local, cleanup],
    action: 'Keep file-by-file scans on your machine and return short findings.',
    caution: 'Workers share memory. A hosted main still receives any findings you send back.',
    sources: ['four', 'llama', 'localTools'],
  },
  'local-qwen3.6-35b-a3b': {
    jobs: [local, research],
    action: 'Split a local search across the inference slots your machine can sustain.',
    caution: 'Each active context needs memory. Check the loaded model ID in LM Studio.',
    sources: ['slots', 'llama'],
  },
  'local-qwen3.8-27b': {
    jobs: [local, cleanup],
    action: 'Give each local worker its own batch of documents.',
    caution: 'Available context and throughput depend on your hardware and active slots.',
    sources: ['qwen', 'batching'],
  },
  [terra]: {
    jobs: [research, edits],
    action: 'Investigate a change, then hand back the files and tests to review.',
    caution: 'Reserve a final integration pass for the main model.',
    sources: ['config'],
  },
  'glm-5.2': {
    jobs: [edits],
    action: 'Ask a second model to check a proposed fix before merging it.',
    caution:
      'The published advisor used the earlier V4 Flash. Version-specific results may differ.',
    sources: ['advisor', 'hn', 'bridge'],
  },
  [opus]: {
    jobs: [edits],
    action: 'Send a difficult change to a separate worker and review its tests.',
    caution: 'Use a narrowly scoped brief so the worker can return a checkable result.',
    sources: ['config'],
  },
  'gemini-4-neon': {
    jobs: [ui],
    action: 'Give a visual brief to a separate drafting session.',
    caution: 'Compare candidate layouts against your actual design requirements.',
    sources: ['design'],
  },
};
type Report = [string, ReceiptId[]];
const exact: Record<string, Record<string, Report>> = {
  [opus]: {
    [haiku]: [
      'Developers keep Opus on the plan and let Haiku scout files or handle independent pieces.',
      ['map', 'explore', 'tasks', 'overhead'],
    ],
    [sonnet]: [
      'A published workflow keeps Opus on review and sends investigation and routine implementation to Sonnet.',
      ['config', 'roles'],
    ],
  },
  'claude-fable-5.2': {
    [sonnet]: [
      'A published Fable setup sends investigation and smaller implementation jobs to Sonnet.',
      ['config'],
    ],
    [opus]: [
      'This Fable setup sends the harder implementation work to Opus before Fable reviews it.',
      ['config'],
    ],
  },
  'gpt-6.2-sol': {
    [terra]: [
      'Sol users delegate investigation and implementation to Terra. A second setup gives Terra the UI checks.',
      ['config', 'codex'],
    ],
    'gpt-6-luna': [
      'Two Sol workflows use Luna for independent exploration or implementation.',
      ['codex', 'luna'],
    ],
    'gpt-6.2-astra': [
      'A Sol user called Astra for difficult design decisions and verified the call in their session logs.',
      ['codex'],
    ],
  },
  'gpt-6.1-sol': {
    'gpt-6-luna': [
      'A developer uses Sol 6.1 to orchestrate Luna workers for coding projects.',
      ['luna'],
    ],
  },
  'gpt-6.2-astra': {
    'gpt-6.2-sol': [
      'One developer used Astra to direct about twelve Sol workers. The report describes usage rather than a quality comparison.',
      ['astra'],
    ],
  },
  'gemini-4-neon': {
    'gemini-4-hydrogen': [
      'Two developers report Neon planning and Hydrogen executing. Review workers can inherit Hydrogen after handoff.',
      ['routing', 'neon', 'hydrogen'],
    ],
    [flash]: [
      'A published OpenCode bridge assigns Neon the plan and DeepSeek Flash the implementation.',
      ['mixed'],
    ],
    'gpt-6.2-sol': [
      'The same bridge assigns Sol a separate review of the executor’s work.',
      ['mixed'],
    ],
  },
  'gemini-4-carbon': {
    'gemini-4-hydrogen': [
      'An Antigravity user traced Hydrogen execution and verification in Carbon orchestrator mode.',
      ['routing'],
    ],
  },
  [terra]: {
    [haiku]: [
      'A published setup puts Terra in charge and sends its review pass to Haiku.',
      ['config'],
    ],
  },
  [flash]: {
    [qwen]: [
      'One developer ran up to four local Qwen workers under a hosted DeepSeek Flash main.',
      ['four'],
    ],
  },
};
const common = [haiku, flash, 'gemini-3.8-flash', qwen, sonnet, 'glm-5.2', 'muse-ember-1.1'];
const confirmedClones: Record<string, ReceiptId[]> = {
  [flash]: ['config', 'contexts'],
  'local-qwen3.6-35b-a3b': ['slots'],
  'local-qwen3.8-27b': ['qwen', 'batching'],
  'claude-opus-4.6': ['compiler'],
};

export function swarmStrategy(main: ModelSpec) {
  if (main.local)
    return 'Start with two independent scans in fresh contexts. Add workers as memory allows. For private files, keep the main and its helpers on-device.';
  if (main.id === flash)
    return 'Use Flash copies for independent edits in fresh contexts. For background scans, one developer paired this main with four local Qwen workers.';
  if (main.id === terra)
    return 'Use Terra copies for separate tasks in fresh contexts. For a second opinion, a published setup sends the review to Haiku 5.5.';
  if (main.released && main.released >= '2026-11-10')
    return 'Start with a small trial in fresh contexts. Reports for this exact same-model swarm are still limited.';
  return 'Try 3–5 copies for independent tasks. Each gets fresh context and the same model’s style. Choose a specialist for a different skill or a second opinion.';
}

export function fitFor(main: ModelSpec, helper: ModelSpec, entry?: PairingEntry): SwarmFit {
  const role = roles[helper.id],
    report = exact[main.id]?.[helper.id];
  if (main.id === helper.id) {
    const observed = confirmedClones[main.id];
    return {
      signal:
        !main.rates || (!observed && main.released && main.released >= '2026-11-10')
          ? 'Community Vote Open'
          : 'Same-Model Swarm',
      specialty: 'Same-model parallel swarm',
      jobs: main.local ? [local, cleanup, research] : [research, edits, ui, cleanup],
      scope: observed
        ? 'Documented same-model setup'
        : 'Parallel strategy · exact model unconfirmed',
      why: 'Give each copy one independent task and a fresh conversation. The main model combines the results.',
      best: 'Independent files, sources or drafts that can be checked together.',
      caution:
        'Copies share the model’s blind spots. Repeated instructions add tokens and simultaneous runs depend on available slots.',
      receipts: [
        ...(observed ?? []),
        'scope',
        ...(main.local ? ['llama' as const] : ['sessions' as const]),
      ],
      rank: 0,
    };
  }
  const favorite =
    (main.id === opus && helper.id === haiku) ||
    (main.id === 'gemini-4-neon' && helper.id === 'gemini-4-hydrogen') ||
    (main.id === 'gpt-6.2-sol' && helper.id === terra);
  if (role) {
    const review = main.id === terra && helper.id === haiku;
    const jobs = review
      ? [edits]
      : main.id === 'gpt-6.2-sol' && helper.id === terra
        ? [research, edits, ui]
        : role.jobs;
    return {
      signal: favorite ? 'Community Favorite' : 'Specialist Pick',
      specialty: review ? 'Independent review' : jobs[0]!,
      jobs,
      scope: favorite
        ? 'Multiple sources report this exact pairing'
        : report
          ? 'Reported with this main model'
          : 'Helper role reported · exact pair unconfirmed',
      why: report?.[0] ?? role.action,
      best: review ? 'A separate check of an implementation.' : role.action,
      caution: role.caution,
      receipts: report?.[1] ?? role.sources,
      rank: favorite ? 0 : report ? 1 : 2,
    };
  }
  return {
    signal: 'Community Vote Open',
    specialty: helper.isCustom ? 'Your assigned role' : 'Open for reports',
    jobs: [],
    scope: 'No verified report for this pairing',
    why:
      helper.isCustom && entry
        ? entry.primaryRole
        : 'Have you run these together? Share the job, the setup and what happened.',
    best: entry?.strengths[0] ?? 'Try a short, checkable task before assigning a batch.',
    caution: entry?.cautions[0] ?? 'This pairing has no verified community result in the guide.',
    receipts: [],
    rank: 3,
  };
}

// A secondary job can have a different brief and a different receipt from the
// helper's default role. The prompt, setup and export all use the selected brief.
const secondaryJobs: Record<string, Partial<Record<Specialty, [string, ReceiptId]>>> = {
  [haiku]: {
    [cleanup]: ['Apply one naming or formatting rule to each batch, then check a sample.', 'roles'],
  },
  [sonnet]: {
    [research]: ['Investigate a folder and return the files that explain the behavior.', 'config'],
  },
  [flash]: {
    [cleanup]: ['Give each worker a separate batch of small, checkable fixes.', 'builder'],
  },
  [qwen]: {
    [cleanup]: ['Run independent file scans locally and send back short findings.', 'four'],
  },
  [terra]: {
    [edits]: ['Implement a bounded change and return its tests to the coordinator.', 'config'],
    [ui]: ['Check the interface against the brief and report visual differences.', 'codex'],
  },
  'gpt-6-luna': {
    [edits]: ['Implement a clearly described change while the main model reviews it.', 'luna'],
  },
};
export function forSpecialty(pair: EnrichedPairing, job: Specialty): EnrichedPairing {
  if (job === 'All Specialties' || pair.fit.specialty === job) return pair;
  const secondary = secondaryJobs[pair.subAgent.id]?.[job];
  const clone = pair.orchestrator.id === pair.subAgent.id;
  const task = (!clone && secondary?.[0]) || pair.fit.best;
  const sources =
    !clone && secondary ? [...new Set([...pair.fit.receipts, secondary[1]])] : pair.fit.receipts;
  return {
    ...pair,
    pairing: { ...pair.pairing, primaryRole: task },
    fit: {
      ...pair.fit,
      specialty: job,
      best: task,
      why: clone ? pair.fit.why : task,
      receipts: sources,
    },
  };
}

export function makePair(main: ModelSpec, helper: ModelSpec): PairingEntry {
  const fit = fitFor(main, helper);
  return {
    id: main.id + '__' + helper.id,
    orchestratorId: main.id,
    subAgentId: helper.id,
    primaryRole: fit.best,
    strengths: [fit.best],
    cautions: [fit.caution],
    harnesses: [
      'OpenCode',
      'Pi',
      ...(main.provider === 'Anthropic' && helper.provider === 'Anthropic' ? ['Claude Code'] : []),
      ...(main.provider === 'OpenAI' && helper.provider === 'OpenAI' ? ['Codex CLI'] : []),
      ...(['gemini-4-carbon', 'gemini-4-neon'].includes(main.id) &&
      helper.id === 'gemini-4-hydrogen'
        ? ['Antigravity']
        : []),
    ],
  };
}
export function pairsFor(main: ModelSpec) {
  const ids = [
    ...(main.tier !== 'flagship' || confirmedClones[main.id] ? [main.id] : []),
    ...Object.keys(exact[main.id] ?? {}),
    ...common,
    ...(main.provider === 'OpenAI' ? [terra] : []),
    ...(main.provider === 'Google' ? ['gemini-4-neon'] : []),
    ...(main.local ? ['local-qwen3.6-35b-a3b', 'local-qwen3.8-27b'] : []),
  ];
  return [...new Set(ids)].map((id) => makePair(main, MODEL_BY_ID[id]!));
}
export function resolvePair(id: string | null) {
  if (!id) return null;
  const parts = id.split('__');
  if (parts.length !== 2) return null;
  const models = parts.map((part) => {
    if (MODEL_BY_ID[part]) return MODEL_BY_ID[part];
    if (!part.startsWith('unlisted/')) return null;
    try {
      return unlistedModel(decodeURIComponent(part.slice(9)));
    } catch {
      return null;
    }
  });
  return models[0] && models[1] ? makePair(models[0], models[1]) : null;
}
