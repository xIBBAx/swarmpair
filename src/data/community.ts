// Each receipt describes what the author actually ran. Role reports and general
// concurrency reports are deliberately separate from observations of an exact pair.
export const receipts = {
  map: [
    'Anthropic · a map drawn in parallel',
    'https://claude.dev/blog/which-claude-model-should-you-build-with/',
    'Opus 5.5 planned map layers and delegated the drawing to parallel Haiku 5.5 workers.',
  ],
  tasks: [
    'Developer report · 182 Claude Code tasks',
    'https://www.reddit.com/user/aidiveyt/comments/1x3cgrm/i_ran_182_claude_code_subagent_tasks_on_haiku_55/',
    'The author compared Haiku, Sonnet and Opus 5.5 workers on the same repository, including lint and test fixes.',
  ],
  explore: [
    'r/ClaudeCode · a smaller Explore worker',
    'https://www.reddit.com/r/ClaudeCode/comments/1x0kzbh/haiku_55_is_40x_cheaper_than_opus_55_your_explore/',
    'The author describes assigning Haiku 5.5 to exploration under Opus 5.5.',
  ],
  roles: [
    'r/ClaudeAI · scout, implementer and planner',
    'https://www.reddit.com/r/ClaudeAI/comments/1xs1d5y/most_of_my_claude_code_tokens_went_to_subagents/',
    'One developer uses Haiku for read-only scouting and simple transformations, Sonnet for implementation and Opus for planning.',
  ],
  config: [
    'GitHub · published planner and worker configuration',
    'https://github.com/NuttapongPun/orchestration-workflow/blob/a1450acfb6ea0ed575ca80083a85507e599b6479/README.md',
    'The configuration lists models separately for investigation, implementation and review, including an all-DeepSeek route.',
  ],
  four: [
    'Local build · four Qwen workers',
    'https://www.reddit.com/r/LocalLLM/comments/1yg3lb6/running_four_qwen435ba3bnvfp4_subagents_with_a/',
    'A developer used DeepSeek V4.1 Flash to direct up to four local Qwen4-35B-A3B workers and reported their memory limits.',
  ],
  slots: [
    'r/LocalLLaMA · Qwen in LM Studio',
    'https://www.reddit.com/r/LocalLLaMA/comments/1uueuks/if_you_use_open_code_or_other_agenting_programs/',
    'An OpenCode user configured parallel LM Studio slots for Qwen3.6-35B-A3B.',
  ],
  qwen: [
    'r/LocalLLaMA · sharing local context capacity',
    'https://www.reddit.com/r/LocalLLaMA/comments/1wpxh2g/how_do_you_use_subagents_multiple_agent_with/',
    'A Qwen3.8-27B user discusses the memory and context available to simultaneous agents.',
  ],
  batching: [
    'Developer test · two local agents on one model',
    'https://www.reddit.com/r/AI_Agents/comments/1vrnotf/i_measured_whether_2_local_agents_hitting_1_model/',
    'A two-worker experiment measured how requests share inference throughput on one machine.',
  ],
  llama: [
    'llama.cpp discussion · concurrent slots',
    'https://github.com/ggml-org/llama.cpp/discussions/23930',
    'A user moved to two inference slots for parallel agents within a fixed memory budget.',
  ],
  builder: [
    'r/opencode · splitting implementation',
    'https://www.reddit.com/r/opencode/comments/1y58d4p/how_do_you_actually_manage_your_agent/',
    'A contributor reports using one to three DeepSeek V4.1 Flash builders after approving a plan.',
  ],
  ui: [
    'r/opencode · Gemini frontend demo',
    'https://www.reddit.com/r/opencode/comments/1w5yi10/gemini_38_flash_is_actually_quite_good/',
    'A participant used Gemini 3.8 Flash with OpenCode for an interactive frontend with 3D and audio.',
  ],
  design: [
    'r/opencode · Gemini 4 design trials',
    'https://www.reddit.com/r/opencode/comments/1y1gsix/new_gemini_4_models/',
    'Participants discuss frontend and design trials with the new Gemini 4 models.',
  ],
  advisor: [
    'OpenCode · a separate GLM advisor',
    'https://www.reddit.com/r/opencode/comments/1ugyxlk/how_to_set_up_deepseek_flash_glm_52_advisor_in/',
    'A published setup used the earlier DeepSeek V4 Flash with GLM-5.2 for a second opinion.',
  ],
  scope: [
    'r/LLMDevs · when to split a task',
    'https://www.reddit.com/r/LLMDevs/comments/1sxonw2/how_many_of_you_are_actually_running_multiagent/',
    'Developers describe parallel independent jobs and the extra coordination needed to combine results.',
  ],
  sessions: [
    'X · Boris Cherny’s parallel sessions',
    'https://x.com/bcherny/status/2007179832300581177',
    'Cherny ran five Claude sessions in separate terminals. This is a session pattern, not a model-pair benchmark.',
  ],
  hn: [
    'Hacker News · Mysti cross-CLI review',
    'https://news.ycombinator.com/item?id=46365105',
    'The author routed work across different coding CLIs and synthesized the results in an external tool.',
  ],
  test: [
    'r/opencodeCLI · delegation benchmark',
    'https://www.reddit.com/r/opencodeCLI/comments/1qlqj0q/benchmarking_with_opencode_opuscodexgemini_flash/',
    'A developer compared agent workflows on two projects. Delegation did not consistently improve token efficiency.',
  ],
  scout: [
    'Everpod · a repository scouting experiment',
    'https://everpod.ai/guides/claude-code-subagents',
    'A worked repository example illustrates keeping exploratory tool output outside the main conversation.',
  ],
  neon: [
    'r/opencode · Neon directing Hydrogen',
    'https://www.reddit.com/r/opencode/comments/1y3dws8/burned_through_my_google_ai_pro_weekly_limit/',
    'The author ran the Neon orchestrator with Hydrogen workers and describes the impact on their plan allowance.',
  ],
  hydrogen: [
    'r/GeminiAI · Neon with Hydrogen subagents',
    'https://www.reddit.com/r/GeminiAI/comments/1y2wa6m/if_youre_on_the_fence_stick_with_opus_less_than_1/',
    'A developer reports using Neon High with Hydrogen High subagents in Antigravity.',
  ],
  routing: [
    'Google developer forum · executor routing',
    'https://discuss.ai.google.dev/t/antigravity-2-34-0-agy-1-5-13-orchestrator-modes-downgrade-verification-subagents-to-hydrogen-and-exclude-gemini-4-neon-from-executor-model/203336',
    'An Antigravity 2.34 user traced verification workers inheriting Hydrogen after the plan handoff.',
  ],
  mixed: [
    'OpenCode plugin author · executor and reviewer',
    'https://www.reddit.com/r/opencode/comments/1yfid4h/mixing_antigravity_devin_claude_cursorgrok_build/',
    'The author configured Neon to delegate execution to DeepSeek V4.1 Flash and review to GPT-6.2 Sol through a bridge.',
  ],
  codex: [
    'r/codex · coordinator and specialists',
    'https://www.reddit.com/r/codex/comments/1ycotq7/spent_an_entire_day_optimizing_codex_so_i_figured/',
    'One Sol 6.2 setup uses Luna for exploration, Terra for UI checks and Astra for critical decisions. The author checked the Astra call in session metadata.',
  ],
  luna: [
    'r/codex · Sol planning and Luna implementation',
    'https://www.reddit.com/r/codex/comments/1y011rl/am_i_the_only_one_using_luna_a_lot_even_today/',
    'The author used Sol 6.1 with Luna. Another developer used Sol 6.2 to direct Luna on implementation.',
  ],
  astra: [
    'r/codex · Astra and twelve Sol workers',
    'https://www.reddit.com/r/codex/comments/1xzf5p4/how_much_codex_usage_are_you_getting_on_the_100/',
    'A participant ran Astra 6.2 with about twelve Sol 6.2 subagents and described the allowance used.',
  ],
  overhead: [
    'r/ClaudeCode · when a solo run wins',
    'https://www.reddit.com/r/ClaudeCode/comments/1xxyc5a/does_delegating_to_cheaper_models_actually_save/',
    'An Opus and Haiku experiment found that the overhead of fresh worker contexts could outweigh the benefits on small reviews.',
  ],
  localTools: [
    'r/opencodeCLI · local model setups',
    'https://www.reddit.com/r/opencodeCLI/comments/1xwr0w6/is_anyone_here_actually_using_freelocal_models/',
    'Developers describe running local OpenCode workflows, including an oMLX setup, and discuss practical limits.',
  ],
  bridge: [
    'Codex discussion · an external worker bridge',
    'https://github.com/openai/codex/discussions/38119',
    'The author built a separate macOS bridge to run third-party workers from Codex.',
  ],
  contexts: [
    'r/opencode · why use multiple DeepSeek sessions',
    'https://www.reddit.com/r/opencode/comments/1yf0x1c/whats_up_with_the_spawn_10_deepseek_subagents/',
    'A practitioner explains how isolated child sessions keep tool output out of the main context and overlap independent waits.',
  ],
  compiler: [
    'Anthropic · building a C compiler',
    'https://www.anthropic.com/research/building-c-compiler',
    'The team ran parallel Opus 4.6 agents on separate worktrees and used a shared test suite to integrate changes.',
  ],
} as const;
export type ReceiptId = keyof typeof receipts;

export const threadTranscripts: Partial<Record<ReceiptId, string>> = {
  sessions: 'https://threadreaderapp.com/thread/2007179832300581177',
};

export const harnessDocs = {
  OpenCode: 'https://opencode.ai/docs/agents/',
  'Claude Code': 'https://code.claude.com/docs/en/sub-agents',
  'Codex CLI': 'https://learn.chatgpt.com/docs/agent-configuration/subagents',
  Pi: 'https://github.com/earendil-works/pi/tree/main/packages/coding-agent/examples/extensions/subagent',
  Antigravity: 'https://antigravity.google/docs/models/',
  'LM Studio': 'https://lmstudio.ai/docs/developer/openai-compat',
} as const;
