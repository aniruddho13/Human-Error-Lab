# HumanErrorLab project status

## Completed work

- [x] 1–2. Inspected the workspace, initialized Git on main, installed locked dependencies and established service boundaries.
- [x] 3–4. Started MySQL 8.4, applied the Prisma migration, seeded the researcher, project and scenario catalog, and implemented authenticated, owner-scoped routes.
- [x] 5–8. Built DemoMart in two modes and verified the shared automation interface, 30 mistakes, baseline, combination generator and bounded failure reduction.
- [x] 9–12. Connected the analysis service, React pages, real-time event feed, screenshot storage, defect management and four export formats.
- [x] 13–16. Added local and Compose startup, tests, the three-arm study and responsive browser checks. Docker verification covered MySQL and Compose configuration. See the remaining platform checks below.
- [x] 17. Added the academic documentation, OpenAPI reference, diagrams, measured results and selected synthetic application screenshots.
- [x] 18. Prepared the public Git history for `aniruddho13/Human-Error-Lab` on `main`. Checked tracked files and commit metadata for local secrets and private contact details.
- [x] 19. Restored the lab after a Cloud restart, checked the service endpoints and registered the owner-only frontend preview for wake.

## Verification record

| Check | Observed result |
|---|---|
| MySQL | MySQL 8.4.13 in Docker with a named volume and separate demomart credentials. Migration and repeatable seed succeeded |
| Lint and build | ESLint and TypeScript passed. Vite built both production applications. Vite reported a non-blocking frontend chunk-size warning |
| Vitest | 22 passed, 0 failed across three suites, including API, database, Socket.IO, component, algorithm, reporter and browser checks |
| Chromium workflow matrix | 62 passed, 0 failed. All 31 corrected cases met their oracle. The defective store produced the 11 intended individual failures and 20 passing controls |
| Selenium | Six targeted Chromium cases passed, including tab synchronization and interrupted draft recovery. A separate registered checkout passed |
| Firefox | Playwright verified corrected Bengali input. The Cloud worker needs a runtime that permits Firefox child processes |
| End-to-end journey | Registration, lab execution, evidence, light theme, report download, tablet and phone navigation and logout passed |
| Visual review | Captures at 1440 and 390 pixels. Tested responsive navigation at 768 pixels. Replaced animated chart transitions for stable captures |
| Exports | Parsed 18 JSON, CSV and Excel records. ExcelJS opened all seven sheets. The 26-page PDF contains all 18 execution sections. Rendered the overview and an evidence page for inspection |
| Analysis | Health and all five Python operations responded. The 18-run cohort gave 66.7% reliability and gain 2. The 10 retained failure occurrences across the workspace triggered four exploratory clusters |
| Deployment | Native API, UI, worker, DemoMart and FastAPI with MySQL in Docker. Compose configuration validated for all six services |

## Data provenance and fixes

The first viewport probe read a submit button's form value and was corrected to inspect visible text. Slow browser initialization invalidated one six-run pilot and one initial matrix case. The pilot remains visible in the dashboard. The readiness limit was increased, and a fresh matrix and study were run. During the first integration pass, Firefox could not launch in the command sandbox. This affected two dependent score and Excel assertions. The fourth failure came from an ambiguous label in a component test. Running the worker in a Firefox-capable environment and selecting the intended button resolved all four.

The main comparison uses only 18 runs in a separate study project. Subsequent regression checks exercised four additional planted faults and two corrected browser cases. The seeded researcher's dashboard therefore has 30 executions, with 19 passed, 10 failed and one inconclusive. The dashboard score is 65.5%. Seed data alone does not create these results. The linked report describes the 18-run project.

## Remaining platform checks

- Verify publication against the [GitHub repository](https://github.com/aniruddho13/Human-Error-Lab) and check the [Verify lab workflow](https://github.com/aniruddho13/Human-Error-Lab/actions/workflows/ci.yml) for hosted results. The verification record above covers local runs.
- The Windows launchers, full six-container build, hosted Actions run, native Edge and Selenium Firefox have not been verified here. Docker on this Cloud instance had about 2 GB free after the MySQL and browser setup. The checked live configuration uses native application processes.
- The lab is intended for isolated development. Keep the shop, mail, environment file, raw exports and private evidence off public hosts. Review [limitations](documentation/LIMITATIONS.md) before interpreting the findings.
