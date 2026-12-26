# Verification plan

Run setup and start the native services. Wait for the API, store and Python health checks before running the integration suite. Use a development installation with no personal data. The suite deletes only the identities it creates. The matrix creates and disposes of its own trial shoppers.

| Command | Evidence and acceptance criterion |
|---|---|
| npm run lint | ESLint finds no errors |
| npm run build | Prisma client, TypeScript and both production web bundles compile |
| npm test | Vitest, Testing Library and Supertest verify users, owner checks, project creation, workflow ordering, cancellation, live events, browsers, minimization, score reconciliation, four report formats and password reset |
| npm run matrix | 31 checks per mode. Defect mode must expose exactly the catalog’s expected individual faults. Corrected mode must meet every default assertion |
| npm run e2e | Chromium completes registration, navigation, a corrected run, a screenshot, theme change, CSV download, responsive navigation and logout |
| npm run experiment | Three six-run arms finish conclusively. Inspect collected signatures against the case-specific truth set |
| npm run screenshots | Capture the researcher's local workspace. Use only a dedicated synthetic installation |

## Engine capability matrix

Both implementations share the driver interface in automation-engine/browser.ts. Supported operations are click, double-click, text entry, selection, history navigation, reload, multiple tabs, browser restart, viewport change and screenshots. Offline, delay and timeout controls are implemented by DemoMart. This makes the workflow observable without modifying a host network.

| Engine and browser | Required installation | Verification in this environment |
|---|---|---|
| Playwright Chromium | Bundled or CHROME_PATH | All 62 single-workflow cases, combined study and UI journey |
| Playwright Firefox | Playwright Firefox | Corrected Bengali input in the integration suite |
| Playwright Edge | EDGE_PATH | Binary unavailable |
| Selenium Chromium | Matching browser and CHROMEDRIVER_PATH | Corrected scenarios 1, 8, 10, 12, 24 and 28, plus the integrated checkout |
| Selenium Firefox | FIREFOX_PATH and GECKODRIVER_PATH | Driver pair unavailable |
| Selenium Edge | EDGE_PATH and EDGEDRIVER_PATH | Binary and driver unavailable |

Run `npm run matrix -- Selenium Chromium` or `npm run matrix -- Playwright Firefox` for additional complete matrices. A missing binary is unsupported. A failure after an installed driver starts is an infrastructure issue until the application assertion is observed.

## Regressions and retesting

The first viewport probe read an HTML button’s form value. The driver now reads the label. A cold browser readiness timeout invalidated a pilot and one initial matrix case. The corrected timeout was used for the full rerun. The first Vitest pass had four failures, three caused by Firefox process startup and one by an ambiguous component selector. With a Firefox-capable runtime and a role-specific selector, the suite passed all 22 checks. No outcome assertion was removed.

For manual review, compare the same three-action sequence from the README in both modes. Open the screenshot from each failed step, check its expected value, export the study, then compare the execution IDs and durations with MySQL. Verify a user from another session cannot fetch the screenshot. Test portrait layouts, long scenario names and navigation with the keyboard.

## Supplemental analysis check

After the study, a separate project ran four intentionally failing actions (2, 10, 12 and 27) with Playwright Chromium. Each reproduced twice. Corrected checks of action 12 in Playwright Firefox and action 1 in Selenium Chromium passed. This brought the workspace to ten findings covering eight distinct signatures. The analysis API returned four experimental clusters. The study-only request, with six findings, correctly reported insufficient data for clustering. These checks were excluded from the 18-run comparison.

The Windows environment file generator was tested with CRLF lines and a second invocation preserved the generated values. Both Dockerfiles passed static build checks and Compose resolved all six services. These checks do not establish that the complete container stack runs.
