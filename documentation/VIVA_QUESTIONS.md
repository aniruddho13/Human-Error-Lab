# Viva preparation

**What is the central research question?**

Can mistakes that pass in isolation produce a reproducible defect when combined? The study measures additional distinct signatures and how much of a triggering sequence can be removed.

**Why implement both store modes?**

The same browser action should expose a known error in one mode and satisfy the same expectation in the other. This gives a useful check on the assertion itself.

**What is a concrete interaction effect?**

The mobile viewport and multiline paste each passed alone. When a shopper pasted two lines after switching to mobile, the defective store retained only the first line.

**Why use two automation engines?**

Playwright and Selenium provide independent implementations of browser actions. They share a workflow and assertion contract. A difference between engines may indicate timing or infrastructure trouble and warrants investigation.

**What is a failure signature?**

It is a stable label for an observable mismatch, such as duplicate-order. It groups occurrences within a project and acts as the condition for accepting a shorter replay.

**Does the reducer find the shortest possible trace?**

It performs bounded chunk removal while preserving the same signature. It can miss shorter alternatives because of the order of removal, the search budget or unstable browser behavior.

**How does a timeout affect reliability?**

An unexpected driver timeout is inconclusive and excluded from the denominator. A deliberately lost payment acknowledgement is part of a test. A wrong order count after a retry is a functional failure.

**What was the observed gain?**

The combined sample contained four distinct planted signatures and the individual sample contained two. The two additional signatures were mobile-lines and delayed-repeat. All 12 verification attempts in the study matched.

**Why is the reported reliability different from the main dashboard?**

The study is a single 18-run project. The dashboard includes pilot and independent validation projects owned by the same researcher. In the study, 12 of 18 executions passed, giving 66.7%.

**How is localization evaluated?**

The researcher declares required support. A local numeric input should normalize Bengali digits when enabled. A requirement that is switched off does not contribute a failure.

**Where is machine learning used?**

Only a sufficient collection of observed failures activates exploratory text clustering. The deterministic scenario oracle still decides the result.

**How do you prevent misuse?**

The browser layer selects a fixed local store, and the API accepts typed plans with bounded action counts. No public target field or user script is executable. The shop database is disposable and the payment button creates synthetic records.
