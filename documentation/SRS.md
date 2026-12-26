# Software requirements specification

## Scope and actors

The researcher creates and runs studies. The developer reviews evidence and verifies a fix. Both use a single owner account for their own projects. Guest workspaces allow short demonstrations. The bundled shop accepts synthetic data only. The research database, browser worker and analysis service run on a trusted development computer.

| ID | Requirement | Acceptance evidence |
|---|---|---|
| F1 | Support registration, login, logout, recovery and preferences | A reset token works once. Private requests fail after logout |
| F2 | Store projects, modes, requirements and templates by owner | A second identity cannot queue a job against the first project |
| F3 | Support 30 interaction mistakes and a normal checkout | Browser matrix checks the visible results in both modes |
| F4 | Generate bounded individual, pair, triple, custom and seeded plans | Identical inputs reproduce the same order. Invalid sequences are rejected |
| F5 | Record controls, live progress and evidence | A paused run can resume or stop. A fresh connection can fetch earlier events |
| F6 | Classify failures and reduce traces | A replay must retain the signature. Two separate trials measure reproduction |
| F7 | Track severity, notes and fix verification | A corrected replay updates the original defect on a pass |
| F8 | Compute aggregate measures and provide four export formats | Stored results agree with the dashboard and export contents |
| F9 | Dispose of experimental shopper data | A new trial starts with a fresh cart and profile |

## Constraints

The worker accepts no URL, arbitrary selector, user script or real payment details. A job has at most eight scenario actions. A batch has at most ten executions including repeats. A user can have at most 30 queued, paused or running executions. A cooperative deadline of 280 seconds and process watchdog at 310 seconds bound worker time. Long paused jobs count toward that time. Browser availability depends on installed executables. The lab retains user evidence until project deletion. A storage preference can disable new screenshots.

## Failure semantics

Passed and failed runs are conclusive. Disabled requirements produce skipped assertions. Missing engines or binaries produce unsupported runs. Driver and infrastructure failures produce inconclusive runs. Explicit cancellation remains separate. No score is displayed with an empty conclusive denominator.
