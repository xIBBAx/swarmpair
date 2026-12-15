# Usage accounting contract probe (offline only)

The loopback usage probe exercises a pinned, non-streaming Chat Completions-like
fixture. It sends one fixed arithmetic prompt to a local HTTP stub, sends no
credentials, refuses external addresses and redirects, and has a timeout and
response-size limit. It is not connected to the dashboard or benchmark runner.

`npm run test:bench` tests the contract entirely against a loopback stub. Tests
cover cached input and reasoning subsets, missing and invalid usage, quote
precision, rate limits, malformed and oversized responses, and timeouts.

Only complete, internally consistent usage can be quoted. Reasoning is already
included in output for this contract; cached input is billed separately from
uncached input. Missing telemetry is not zero. Quotes use a caller-supplied
versioned rate card and return an exact rational number of micro-USD for
aggregation, not an actual provider charge. The fixture's test rate has no
relationship to any model's prices.

Live credentials, streaming, provider-specific schema variants, bill/invoice
reconciliation, retries, arbitrary tasks and real performance are out of scope.
