import type { CSSProperties } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import type {
  DeepSeekTier,
  WorkloadAssumptions,
  WorkloadProfileId,
} from '../types/swarmpair';
import { HARNESS_OPTIONS } from '../data/models';
import { DEFAULT_ASSUMPTIONS, WORKLOAD_PROFILE_LIST } from '../lib/economics';

interface WorkloadControlsProps {
  assumptions: WorkloadAssumptions;
  selectedHarness: string;
  onChangeAssumptions: (next: WorkloadAssumptions) => void;
  onChangeHarness: (harness: string) => void;
}

export function WorkloadControls({
  assumptions,
  selectedHarness,
  onChangeAssumptions,
  onChangeHarness,
}: WorkloadControlsProps) {
  const orchPct = Math.round(assumptions.orchestratorShare * 100);
  const subPct = 100 - orchPct;
  const cachePct = Math.round(assumptions.cacheHitRate * 100);

  const isDefault =
    assumptions.profile === DEFAULT_ASSUMPTIONS.profile &&
    Math.abs(assumptions.cacheHitRate - DEFAULT_ASSUMPTIONS.cacheHitRate) < 0.001 &&
    Math.abs(assumptions.orchestratorShare - DEFAULT_ASSUMPTIONS.orchestratorShare) <
      0.001 &&
    assumptions.deepseekTier === DEFAULT_ASSUMPTIONS.deepseekTier &&
    selectedHarness === 'All';

  const splitSliderStyle = {
    '--attr-min': 5,
    '--attr-max': 50,
    '--control-value': orchPct,
  } as CSSProperties;

  const cacheSliderStyle = {
    '--attr-min': 0,
    '--attr-max': 95,
    '--control-value': cachePct,
  } as CSSProperties;

  const setProfile = (profile: WorkloadProfileId) => {
    onChangeAssumptions({ ...assumptions, profile });
  };

  const setDeepSeekTier = (deepseekTier: DeepSeekTier) => {
    onChangeAssumptions({ ...assumptions, deepseekTier });
  };

  const handleReset = () => {
    onChangeAssumptions({ ...DEFAULT_ASSUMPTIONS });
    onChangeHarness('All');
  };

  return (
    <section
      aria-label="Work split and savings assumptions"
      className="mb-5 overflow-hidden rounded-xl border border-[#EAE5D8] bg-[#F4F1E7]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAE5D8] px-4 py-2.5">
        <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#6A655C]">
          Work Split &amp; Savings Assumptions (Live Recalculation)
        </span>
        {!isDefault && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] text-[#6A655C] underline decoration-[#DCD6C8] underline-offset-2 transition-colors hover:text-[#191816]"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
            Reset defaults
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 divide-y divide-[#EAE5D8] md:grid-cols-2 lg:grid-cols-[1.04fr_1.08fr_1.24fr_0.94fr] lg:divide-x lg:divide-y-0">
        {/* Control 1: Work Split Slider */}
        <div className="px-4 py-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="orchestrator-share-slider"
              className="text-[12px] font-medium text-[#6A655C]"
            >
              Work Split
            </label>
            <span className="font-mono text-[11.5px] font-semibold text-[#191816] tabular-nums">
              {orchPct}% Main / {subPct}% Helper
            </span>
          </div>
          <div className="mt-1.5">
            <input
              id="orchestrator-share-slider"
              type="range"
              min={5}
              max={50}
              step={1}
              value={orchPct}
              style={splitSliderStyle}
              aria-valuetext={`${orchPct} percent Main AI, ${subPct} percent Helper AI`}
              onChange={(e) =>
                onChangeAssumptions({
                  ...assumptions,
                  orchestratorShare: Number(e.target.value) / 100,
                })
              }
              className="editorial-slider"
            />
          </div>
          <div className="mt-0.5 flex justify-between font-mono text-[10px] text-[#8A8478] tabular-nums">
            <span>5% light check</span>
            <span>50% heavy review</span>
          </div>
        </div>

        {/* Control 2: Prompt Cache Hit Rate Slider */}
        <div className="px-4 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="cache-hit-slider"
              className="text-[12px] font-medium text-[#6A655C]"
            >
              Cache Hit Rate
            </label>
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[11.5px] font-semibold text-[#191816] tabular-nums">
                {cachePct}% Cached
              </span>
              <div className="inline-flex overflow-hidden rounded-md border border-[#DCD6C8] bg-[#FFFFFF]">
                {[0, 75].map((preset) => {
                  const active = cachePct === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        onChangeAssumptions({
                          ...assumptions,
                          cacheHitRate: preset / 100,
                        })
                      }
                      className={[
                        'cursor-pointer px-1.5 py-0.5 font-mono text-[10px] tabular-nums transition-colors',
                        active
                          ? 'bg-[#191816] text-[#FBF9F2]'
                          : 'text-[#6A655C] hover:bg-[#FBF9F2]',
                      ].join(' ')}
                    >
                      {preset}%
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="mt-1.5">
            <input
              id="cache-hit-slider"
              type="range"
              min={0}
              max={95}
              step={1}
              value={cachePct}
              style={cacheSliderStyle}
              aria-valuetext={`${cachePct} percent cached input tokens`}
              onChange={(e) =>
                onChangeAssumptions({
                  ...assumptions,
                  cacheHitRate: Number(e.target.value) / 100,
                })
              }
              className="editorial-slider"
            />
          </div>
          <div className="mt-0.5 flex justify-between font-mono text-[10px] text-[#8A8478] tabular-nums">
            <span>0% cold start</span>
            <span>95% repeat loop</span>
          </div>
        </div>

        {/* Control 3: Reading : Writing Ratio Segmented Control */}
        <div className="px-4 py-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[12px] font-medium text-[#6A655C]">
              Reading : Writing Mix
            </span>
            <span className="font-mono text-[10.5px] text-[#8A8478]">
              Workload
            </span>
          </div>
          <div
            role="group"
            aria-label="Reading to writing token ratio"
            className="mt-2 grid grid-cols-3 divide-x divide-[#DCD6C8] overflow-hidden rounded-lg border border-[#DCD6C8] bg-[#FFFFFF]"
          >
            {WORKLOAD_PROFILE_LIST.map((profile) => {
              const active = assumptions.profile === profile.id;
              return (
                <button
                  key={profile.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setProfile(profile.id)}
                  title={profile.description}
                  className={[
                    'cursor-pointer whitespace-nowrap px-1.5 py-1.5 font-mono text-[10.5px] font-medium transition-colors',
                    active
                      ? 'bg-[#191816] text-[#FBF9F2]'
                      : 'text-[#6A655C] hover:bg-[#FBF9F2] hover:text-[#191816]',
                  ].join(' ')}
                >
                  {profile.label}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] leading-snug text-[#8A8478]">
            {WORKLOAD_PROFILE_LIST.find((p) => p.id === assumptions.profile)?.description}
          </p>
        </div>

        {/* Control 4: Tool Filter + DeepSeek Peak / Off-Peak Toggle */}
        <div className="flex flex-col justify-between gap-2.5 px-4 py-3.5">
          <div>
            <label
              htmlFor="harness-filter"
              className="block text-[12px] font-medium text-[#6A655C]"
            >
              Works With
            </label>
            <div className="relative mt-1.5">
              <select
                id="harness-filter"
                value={selectedHarness}
                onChange={(e) => onChangeHarness(e.target.value)}
                className="w-full cursor-pointer appearance-none rounded-lg border border-[#DDD7C9] bg-[#FFFFFF] py-1.5 pr-8 pl-2.5 font-mono text-[11.5px] text-[#191816]"
              >
                <option value="All">Any AI Tool</option>
                {HARNESS_OPTIONS.map((harness) => (
                  <option key={harness} value={harness}>
                    {harness}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8478]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="font-mono text-[11px] text-[#6A655C]">DeepSeek Rate</span>
            <div
              role="group"
              aria-label="DeepSeek pricing tier"
              className="inline-flex divide-x divide-[#DCD6C8] overflow-hidden rounded-lg border border-[#DCD6C8] bg-[#FFFFFF]"
            >
              {(
                [
                  { id: 'peak', label: 'Peak' },
                  { id: 'off-peak', label: 'Off-Peak' },
                ] as const
              ).map((tier) => {
                const active = assumptions.deepseekTier === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDeepSeekTier(tier.id)}
                    className={[
                      'cursor-pointer px-2 py-1 font-mono text-[10.5px] font-medium transition-colors',
                      active
                        ? 'bg-[#191816] text-[#FBF9F2]'
                        : 'text-[#6A655C] hover:bg-[#FBF9F2]',
                    ].join(' ')}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
