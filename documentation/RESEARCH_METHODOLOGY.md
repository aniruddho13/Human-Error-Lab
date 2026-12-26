# Research methodology

## Question and design

How many additional known workflow failures are observed under selected combined mistakes? The unit is one browser execution on a fresh synthetic cart. The independent variable is the plan family. Hold store version, defect mode, Chromium, Playwright, default input requirements, one notebook, persona delay of 40 ms and execution budget constant.

| Arm | Plans in order | Execution budget |
|---|---|---:|
| A. Normal | Six repetitions of baseline checkout | 6 |
| B. Individual | 1, 8, 19, 28, 22, 30 as separate trials | 6 |
| C. Combined | [11,1], [11,8], [11,28,19], [22,30], [28,11], [22,19] | 6 |

Use `npm run experiment` from a second terminal while the application is running. The script creates a project under the local researcher identity. Keep the worker available. Use `npm run experiment -- --document` only when intentionally replacing the checked-in observations. Preserve older results in Git before updating the study.

## Ground truth

The store contains 11 planted single-action failures and two interactions. Catalog signatures identify duplicate payment, repeated feedback, lost notes on Back or refresh, stale cart, Bengali digits, missing offline feedback, interrupted save, timeout retry, concurrent writes and stale address overwrite. The combined signatures are mobile-lines and delayed-repeat. Each planned execution has an explicit set of expected signatures in scripts/experiment.ts. A reported signature outside that set is counted as a false positive.

Count distinct known signatures per arm against the same denominator of 13. Compare the combined signature set with the individual set. For each finding record a bounded search and two independent verification replays. Report cumulative worker durations including evidence and replay work, excluding queue delay. Verification and candidate search do not count as new primary executions.

## Exclusions and interpretation

The first six-run pilot included a browser readiness timeout and was excluded as a whole. The replacement was started in a new project after increasing readiness timeouts. It used the same plans and budgets. The global dashboard includes the pilot. The study uses only runs 7–24 in the recorded installation. The script aborts if an arm contains an inconclusive execution.

These plans were selected with knowledge of the seeded interactions. The combined arm also contains more browser actions. Six copies of a normal checkout measure repeatability of that path. They cannot represent all normal use. Do not infer population rates, statistical significance, comparative engine speed or general superiority from this demonstration.

See the [observed results](EXPERIMENT_RESULTS.md) and [formula definitions](ALGORITHMS.md).
