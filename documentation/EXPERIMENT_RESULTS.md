# Checkout experiment

Observed 2026-12-26T05:54:46.239Z. Playwright, Chromium, DemoMart defect mode, MySQL 8.4. Each arm has six independent carts. Each execution includes startup, assertions, evidence and any reduction or verification work. Queue time is excluded.

| Approach | Runs | Defects | Detection | False positives | Seconds | Verified | Mean reduction |
|---|---:|---:|---:|---:|---:|---:|---:|
| Normal | 6 | 0 | 0% | 0 | 45.57 | — | — |
| Individual | 6 | 2 | 15.4% | 0 | 112.84 | 100% (4/4) | 0% |
| Combined | 6 | 4 | 30.8% | 0 | 137.46 | 100% (8/8) | 33.3% |

Combination gain = 2 (mobile-lines, delayed-repeat). Detection uses all 13 seeded signatures, including signatures outside this small sample. A dash means there was no failure to replay. False positives count findings outside the predeclared expected set for that trial.

## Observed traces

### Normal

- Run 7 · baseline · no failure
- Run 8 · baseline · no failure
- Run 9 · baseline · no failure
- Run 10 · baseline · no failure
- Run 11 · baseline · no failure
- Run 12 · baseline · no failure

### Individual

- Run 13 · 1 · duplicate-order
- Run 14 · 8 · refresh-draft
- Run 15 · 19 · no failure
- Run 16 · 28 · no failure
- Run 17 · 22 · no failure
- Run 18 · 30 · no failure

### Combined

- Run 19 · 11 → 1 · duplicate-order
- Run 20 · 11 → 8 · refresh-draft
- Run 21 · 11 → 28 → 19 · mobile-lines
- Run 22 · 22 → 30 · delayed-repeat
- Run 23 · 28 → 11 · no failure
- Run 24 · 22 → 19 · no failure



```mermaid
xychart-beta
  title "Distinct signatures"
  x-axis [Normal, Individual, Combined]
  bar [0, 2, 4]
```



```mermaid
xychart-beta
  title "Cumulative worker time in milliseconds"
  x-axis [Normal, Individual, Combined]
  bar [45573, 112842, 137457]
```

The combinations were selected to exercise planted faults. Equal run counts do not equalize action counts. This is a functional demonstration, with no claim of statistical significance or effectiveness on other sites.
