import { MODELS } from '../data/models';
import { formatRateExact } from '../lib/economics';

export function MethodologyFooter() {
  return (
    <footer
      id="methodology"
      className="mt-12 scroll-mt-16 border-t border-[#D5D1C7] pt-8 pb-14"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Formula & Transparency */}
        <div className="space-y-4 lg:col-span-6">
          <div>
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-[#848078]">
              04 · Methodology &amp; Auditable Cost Formula
            </span>
            <h2 className="editorial-heading mt-1 text-[22px] font-medium text-[#141413]">
              Deterministic Blended Token Economics
            </h2>
          </div>

          <div className="editorial-scroll overflow-x-auto rounded-[2px] border border-[#E5E2DA] bg-[#FFFFFF] px-3.5 py-3.5 font-mono text-[10.25px] leading-relaxed text-[#141413] tabular-nums">
            <div className="whitespace-nowrap text-[#848078]">
              // Effective cost per 1M workflow tokens for any model M
            </div>
            <div className="mt-1 whitespace-nowrap">
              effectiveCost(M) = r_in × ((1 - c) × input_M + c × cached_M) + r_out × output_M
            </div>

            <div className="mt-3 whitespace-nowrap text-[#848078]">
              // Paired stack blended cost (Orchestrator O + Sub-Agent S)
            </div>
            <div className="mt-1 whitespace-nowrap text-[#0F5C4D]">
              blendedCost(O, S) = w_O × effectiveCost(O) + (1 - w_O) × effectiveCost(S)
            </div>

            <div className="mt-3 whitespace-nowrap text-[#848078]">
              // Relative reduction against Solo Orchestrator baseline
            </div>
            <div className="mt-1 whitespace-nowrap">
              savingsPct = ((effectiveCost(O) - blendedCost(O, S)) / effectiveCost(O)) × 100
            </div>
          </div>

          <p className="text-[13px] leading-relaxed text-[#57544E]">
            SwarmPair separates deterministic API pricing math from
            community-reported stack preferences. Pricing reflects official
            December 2026 standard list rates and excludes enterprise discounts
            or regional uplifts.
          </p>

          <dl className="grid grid-cols-2 gap-3 border-t border-[#E5E2DA] pt-3 font-mono text-[11px] text-[#57544E] sm:grid-cols-4">
            <div>
              <dt className="text-[#848078]">r_in / r_out</dt>
              <dd className="mt-0.5 text-[#141413]">10:1 · 4:1 · 2:1</dd>
            </div>
            <div>
              <dt className="text-[#848078]">c (cache hit)</dt>
              <dd className="mt-0.5 text-[#141413]">0% – 95% (75% def)</dd>
            </div>
            <div>
              <dt className="text-[#848078]">w_O (orch share)</dt>
              <dd className="mt-0.5 text-[#141413]">5% – 50% (20% def)</dd>
            </div>
            <div>
              <dt className="text-[#848078]">Unit basis</dt>
              <dd className="mt-0.5 text-[#141413]">USD / 1M tokens</dd>
            </div>
          </dl>
        </div>

        {/* Right: Reference Rate Schedule Table */}
        <div className="lg:col-span-6">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-[#848078]">
              Published Rate Schedule (Dec 2026 · USD / 1M)
            </span>
            <span className="font-mono text-[10.5px] text-[#848078]">
              src/data/models.ts
            </span>
          </div>

          <div className="editorial-scroll overflow-x-auto rounded-[2px] border border-[#E5E2DA] bg-[#FFFFFF]">
            <table className="w-full border-collapse text-left font-mono text-[11.5px] tabular-nums">
              <thead>
                <tr className="border-b border-[#E5E2DA] bg-[#F3F1EC] text-[10.5px] uppercase tracking-[0.05em] text-[#57544E]">
                  <th className="px-3 py-2 font-medium">Model</th>
                  <th className="px-2.5 py-2 text-right font-medium">Input</th>
                  <th className="px-2.5 py-2 text-right font-medium">Cached</th>
                  <th className="px-2.5 py-2 text-right font-medium">Output</th>
                  <th className="px-3 py-2 text-right font-medium">Ctx</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE5]">
                {MODELS.map((model) => (
                  <tr key={model.id}>
                    <td className="px-3 py-1.5 font-sans text-[12px] font-medium text-[#141413]">
                      {model.name}
                      {model.footnote && (
                        <span className="ml-1 font-mono text-[10px] text-[#9A5B13]">
                          *
                        </span>
                      )}
                      {model.offPeakRates && (
                        <span className="ml-1 font-mono text-[10px] text-[#0F5C4D]">
                          †
                        </span>
                      )}
                    </td>
                    <td className="px-2.5 py-1.5 text-right text-[#141413]">
                      {formatRateExact(model.rates.inputPerM)}
                    </td>
                    <td className="px-2.5 py-1.5 text-right text-[#57544E]">
                      {formatRateExact(model.rates.cachedInputPerM)}
                    </td>
                    <td className="px-2.5 py-1.5 text-right text-[#141413]">
                      {formatRateExact(model.rates.outputPerM)}
                    </td>
                    <td className="px-3 py-1.5 text-right text-[#848078]">
                      {model.contextWindow}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-2 space-y-0.5 font-mono text-[10.5px] text-[#848078]">
            <p>* Gemini 3.8 Flash: Promo rate through Dec 31, 2026.</p>
            <p>
              † DeepSeek V4.1 Flash off-peak (50% off): $0.15 in / $0.003 cached /
              $0.60 out.
            </p>
          </div>
        </div>
      </div>

      {/* Colophon */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E2DA] pt-5 font-mono text-[11px] text-[#848078]">
        <div>
          SwarmPair · Independent AI Coding Stack Index · MIT Code / CC-BY 4.0
          Data
        </div>
        <div>
          Maintained by{' '}
          <a
            href="https://ibrahimsultan.com"
            target="_blank"
            rel="noreferrer noopener"
            className="text-[#57544E] underline decoration-[#D5D1C7] underline-offset-2 transition-colors hover:text-[#141413]"
          >
            Ibrahim Sultan (ibrahimsultan.com)
          </a>
        </div>
      </div>
    </footer>
  );
}
