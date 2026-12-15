# Offline benchmark foundation

This is deterministic **runner verification**, not an AI benchmark. It invokes no
providers, downloads no models, requires no API credentials and spends $0 in API
charges. The fixture provider returns authored fixes; identical successful
outcomes for solo/pair/swarm prove control flow and grading only.

## Run

From the repository root using Node 22.12+:

```sh
npm run test:bench
npm run bench -- plan bench/fixtures/smoke.json
npm run bench -- run bench/fixtures/smoke.json --mock
# Use the run directory printed by the preceding command:
npm run bench -- verify bench/runs/mock-<id>
npm run bench -- export bench/runs/mock-<id> public/benchmarks/offline-smoke.json
npm run typecheck
npm run build
npm test
```

The smoke manifest contains three authored JavaScript tasks, three strategies and
two repetitions (18 slots). The controller interleaves slots deterministically
using the seed. Each slot has its own directory, global token/virtual-cost
reservations, event sequence and separate subprocess evaluator. Parallel workers
reserve before yielding and own disjoint fixture files. The evaluator applies
only exact allowlisted fixture edits and checks functional behavior; never use
it to execute arbitrary external patches. There is no container security boundary.

Artifacts: manifest.json includes environment, planned slots and code hashes;
each slot includes events.jsonl/result.json and, when available, patch.json and
grade.json. results.json retains the full denominator. Verify reconciles ledger
events and slot outcomes, checks patch hashes and replays graded patches before
exporting a narrow mock-only summary. Raw run directories are ignored by Git.
Only the mock summary goes to public/benchmarks/; the UI does not rank models
or expose fictional token/cost/speed statistics. The virtual ledger uses an
illustrative integer rate (uncached 2, cached 1, output 5 micro-USD per token)
solely to test bookkeeping. No model-quality or economics inference is valid.

The existing community receipts and estimated cost UI are unchanged.

## Remaining boundary

This is a first offline implementation, not the entire production roadmap.
Real endpoint and local inference adapters, OCI isolation for arbitrary tasks,
persistent resumable scheduler, external task suites, richer topology controls,
provider billing reconciliation, statistically matched comparisons and a real
evidence leaderboard remain pending. No paid execution path exists. Browser tests
cover display and fail-closed handling when Playwright Chromium is available.
