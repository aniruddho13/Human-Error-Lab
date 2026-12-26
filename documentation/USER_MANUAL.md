# User manual

## First experiment

Choose **Try live demo** on the landing page to create a guest workspace, or **Get started** to register. A guest account has no recovery address. Use a persistent account for work you want to revisit.

1. In **Projects**, open a project or create one. Choose the DemoMart mode, engine, browser and required input support. The store is the only target.
2. Open **Simulation lab**. The default action is **Accidental double-click**. The browser should show one order after confirmation. In defect mode the expected planted failure is two orders.
3. Press **Run simulation**. The local worker creates a fresh synthetic shopper, drives the browser and stores the observed result. The top preview is an example of the store. Evidence in the execution log comes from the active browser.
4. Check the lower panel or choose **Live monitor**. Pause takes effect before another action. Resume continues the sequence. Stop abandons remaining actions and releases the trial. Already completed steps remain visible.
5. In **Defects**, choose the occurrence, read the screenshot, compare expected and observed values, and add a note. Re-run the reduced case or choose **Verify corrected**. Verification uses the corrected store. If the signature returns on a later run, the defect reopens.
6. In **Report center**, select two execution IDs to compare. Use the filters to download matching runs. The date filters cover whole UTC dates. Large histories are split into pages of 100.

## Workflows and profiles

Click a mistake to add it and click again to remove it. Use the arrows to change order and select a row to edit its expectation. A custom expectation compares normalized text. Clear a mistake by removing it. A template saves the mode, selection, order, timing, seed, overrides and persona configuration. Saved templates appear under the current project.

Single schedules one mistake per trial. Pairwise and Triples use the input order. Custom preserves all checked actions in one trial. Baseline runs normal checkout. Seeded samples from the checked set. The run budget caps unique plans. Repetitions apply to each plan. Keep the product at ten or below. The persona editor lets you choose preferred mistakes, sampling bias, delay and budget. These are adjustable models of behavior.

## Localized input

Enable Bengali digits to expect normalization of ০১২৩৪৫৬৭৮৯ to 0123456789. The same numeric scenario checks a synthetic mobile format when that requirement is enabled. Other checks cover a Bengali name, a bilingual address, whitespace, punctuation and local date formats. Disabled requirements are skipped. For exact values inspect shared/catalog.ts.

## DemoMart by hand

Open the local store on port 3001. Search the products, add an item, leave delivery notes and select **Confirm payment**. An anonymous shopper is created automatically. For a reusable synthetic account choose **Account** and a .test address. The mode selector resets the current store state. **Reset** restores one notebook and an empty order history. The transport panel simulates local interruptions. All prices and payments are illustrative.

## Privacy and recovery

Settings controls the profile name, theme, notifications, defaults and retention of future screenshots. Deleting a project also deletes its evidence and comments. Archive it to retain the history. Use **Forgot password?** on the login page and open the newest local mail file or development SMTP inbox. The one-time link is valid for 15 minutes. Never share a password or reset message.
