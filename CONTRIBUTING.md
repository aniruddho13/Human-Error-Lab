# Contributing

Start with [installation](documentation/INSTALLATION.md) and [the test plan](documentation/TEST_PLAN.md). Use small commits and preserve existing research records. Run the formatter, lint, build and test commands before submitting a change.

For a new interaction, define the requirement and expected visible state first. Add a stable catalog entry, implement the browser action through the shared driver, and add independent checks of the broken and corrected behavior. Keep the setup outside the optional action list. Update compatibility rules and declare the new ground truth before measuring a new experiment. Record changes to budgets, timeouts and the detection denominator.

Use disposable identities only. Never include environment files, tokens, local mail, raw execution evidence or private browser captures. Documentation screenshots must come from a clean synthetic demonstration. Keep automated testing restricted to the bundled store.

The CI workflow checks installation, build, lint, the integration suite, browser matrix and user journey. Report operating system, driver version, expected result and observed status when filing a bug. Avoid posting credentials or local paths that identify a person.
