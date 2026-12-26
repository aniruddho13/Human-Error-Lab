# Algorithms and interpretation

## Combination generator

The ordered input is a list of scenario IDs. IDs 1–30 represent mistakes. ID 0 belongs to the normal checkout. In Single mode each selected action starts a separate cart. In Custom mode all selected actions share a cart. The pair and triple strategies enumerate ordered subsequences in the supplied order. Reverse the inputs to test the opposite order.

```mermaid
flowchart LR
 A[Selected IDs] --> B{Strategy}
 B --> C[Enumerate or sample candidates]
 C --> D{Compatible}
 D -->|No| C
 D -->|Yes| E[Retain unique plan]
 E --> F{Budget or search limit}
 F -->|More| C
 F -->|Reached| G[Commit jobs]
```

Compatibility forbids duplicate IDs and two payment workflows in one sequence. Session expiry must come last. A tab closure cannot share a trial with the cart synchronization or browser-close checks. The default target is fixed at the service level. The API validates the batch again before inserting rows.

The seeded strategy uses a 32-bit linear congruential generator with multiplier 1,664,525 and increment 1,013,904,223. It draws one to three actions without replacement. Each draw may favor the persona’s preferred actions with probability p when available. The other branch samples the entire remaining pool, so p is a bias parameter rather than the final observed frequency. Attempts stop after 20 times the run budget. Sampling can yield fewer plans than requested. Persona delay is divided by the speed multiplier. These are synthetic parameters.

## Failure reduction

```mermaid
flowchart TD
 A[Original sequence and signature] --> B[Delete a chunk of optional actions]
 B --> C[Create fresh checkout and replay]
 C --> D{Same signature present}
 D -->|Yes| E[Keep shorter sequence]
 D -->|No| F[Try another chunk or finer split]
 E --> G{More candidates and budget}
 F --> G
 G -->|Yes| B
 G -->|No| H[Replay retained sequence twice]
 H --> I[Save attempts and reduction]
```

Setup always creates the same fresh profile, single notebook and authenticated synthetic shopper. It stays outside the removable actions. Search starts with two chunks. After a match the reducer adopts that candidate and starts again. Without a match it increases granularity. It tests up to ten candidates per occurrence. The last two replays are verification trials. A different defect cannot justify removal. A trial can expose more than one signature.

For example, run 21 started with actions 11, 28 and 19. A fresh cart still lost the second line after removing action 11. Actions 28 and 19 each passed alone. The retained pair reproduced the mobile-lines signature. Action counts refer to catalog scenarios, not individual DOM operations. A bounded greedy search cannot guarantee the globally shortest sequence.

## Measures

| Measure | Formula | Interpretation |
|---|---|---|
| Reliability | 100 × passed / (passed + failed) | Fraction of conclusive runs that meet expectations |
| Reproduction | 100 × successful final replays / final replays attempted | Stability of the retained sample |
| Reduction | 100 × (original length − retained length) / original length | Optional actions removed per finding |
| Combination gain | Size of combined signature set minus its intersection with the individual signature set | Distinct additional findings |
| Seeded detection | 100 × distinct known signatures found / 13 | Coverage of this store’s planted faults |

An empty denominator produces an unavailable rate. Mean reduction averages occurrence percentages, including zero for retained singles. A run with multiple failed steps contributes one failed run. The distribution chart counts occurrences. The experiment counts distinct signatures across each arm.

## Classification and analysis

The catalog maps each assertion to an observable failure class. A mismatch emits its stable signature. A mobile paste or a slow repeat has a separate interaction signature. The engine recognizes duplicate operations, data loss, inconsistent state, validation, navigation, feedback, recovery, synchronization and rendering defects. Infrastructure errors are kept separate. Input requirements determine whether an assertion is scored.

FastAPI uses Pandas group summaries and NumPy descriptive statistics. Once an analysis contains at least ten observed findings and three distinct signatures, scikit-learn transforms the unique class and signature texts with TF-IDF and groups them by agglomerative clustering. Labels are experimental and relative to the observed set. They do not override the assertion, estimate human frequency or establish separate root causes.
