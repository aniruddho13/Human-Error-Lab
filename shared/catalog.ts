export const categories = [
  "Baseline",
  "Clicking",
  "Navigation",
  "Input",
  "Interruption",
  "Session & device",
];
export const types = [
  "Duplicate operation",
  "Data loss",
  "State inconsistency",
  "Validation failure",
  "Unexpected navigation",
  "Missing user feedback",
  "Recovery failure",
  "Synchronization conflict",
  "Rendering issue",
  "Automation infrastructure failure",
  "Inconclusive result",
];
export const requirements = {
  bengali: true,
  mixed: true,
  date: true,
  mobile: true,
};
export type Requirements = typeof requirements;
export const samples = {
  digits: "০১২৩৪৫৬৭৮৯",
  phone: "+৮৮০ ১৭০০-০০০০০০",
  name: "নমুনা রহমান",
  address: "Road 7, ধানমন্ডি।  ঢাকা",
  date: "২১/০২/২০২৬",
  english: "21/02/2026",
};
const rows: [string, string, string, number, string?, (keyof Requirements)?][] =
  [
    ["Normal checkout", "Confirm one fake payment", "1 order", 0],
    [
      "Accidental double-click",
      "Double-click Confirm payment",
      "1 order",
      0,
      "duplicate-order",
    ],
    [
      "Repeated submission",
      "Press Send feedback three times",
      "1 response",
      0,
      "repeated-feedback",
    ],
    [
      "Adjacent button",
      "Choose Review cart next to Confirm, then return",
      "Review cart",
      4,
    ],
    [
      "Early click",
      "Start loading shipping options and click Select before ready",
      "Please wait",
      5,
    ],
    [
      "Disabled action",
      "Click the unavailable coupon and check its explanation",
      "Coupon unavailable",
      5,
    ],
    [
      "Back during checkout",
      "Fill delivery notes, open review and go back",
      "Leave at gate",
      1,
      "back-draft",
    ],
    [
      "Forward after return",
      "Open review, go back and then forward",
      "Review cart",
      4,
    ],
    [
      "Refresh a form",
      "Enter an unsaved note and reload",
      "Leave at gate",
      1,
      "refresh-draft",
    ],
    [
      "Accidental page closure",
      "Close the checkout tab and reopen the saved cart",
      "1 item",
      6,
    ],
    [
      "Parallel carts",
      "Add one item in another tab and check the original cart",
      "2 items",
      7,
      "stale-cart",
    ],
    ["Surrounding spaces", "Validate a padded Bengali name", samples.name, 3],
    [
      "Bengali digits",
      "Check Bengali numeric input and a synthetic mobile number",
      "0123456789",
      3,
      "digit-locale",
      "bengali",
    ],
    [
      "Mixed address",
      "Enter a bilingual address with Bengali punctuation",
      "Road 7, ধানমন্ডি। ঢাকা",
      3,
      undefined,
      "mixed",
    ],
    [
      "Duplicated paste",
      "Paste the same postcode twice",
      "Invalid postcode",
      3,
    ],
    [
      "Incorrect date format",
      "Validate local dates, then enter a malformed date",
      "Invalid date",
      3,
      undefined,
      "date",
    ],
    ["Required field empty", "Try to validate a blank field", "Required", 3],
    [
      "Repeated character",
      "Enter four repeated characters in a product code",
      "Check spelling",
      3,
    ],
    ["Mixed case", "Enter a mixed-case voucher", "SAVE", 3],
    [
      "Multiline paste",
      "Paste two lines of delivery instructions",
      "Gate 2, Floor 3",
      8,
    ],
    [
      "Long bounded input",
      "Enter 180 characters in the notes validator",
      "Too long",
      3,
    ],
    [
      "Offline interruption",
      "Switch the local transport offline and try to save",
      "Offline · retry",
      5,
      "silent-offline",
    ],
    [
      "Slow connection",
      "Enable a delayed delivery estimate and wait for it",
      "Estimate ready",
      6,
    ],
    [
      "Refresh a pending request",
      "Reload while the estimate is pending and request again",
      "Estimate ready",
      6,
    ],
    [
      "Close during autosave",
      "Edit the autosaved draft, close the browser and restore",
      "Recent draft",
      1,
      "interrupted-save",
    ],
    [
      "Retry after timeout",
      "Lose a local acknowledgement and retry payment",
      "1 order",
      0,
      "retry-order",
    ],
    [
      "Session expiration",
      "Expire the synthetic session and attempt to save",
      "Sign in again",
      6,
    ],
    [
      "Concurrent edits",
      "Save a new profile in a second tab, then submit stale data",
      "Conflict",
      7,
      "write-conflict",
    ],
    [
      "Viewport switch",
      "Narrow the checkout to a phone and check payment controls",
      "Payment visible",
      8,
    ],
    [
      "Return to stale form",
      "Open another page, update the address, then restore and save old data",
      "New address",
      2,
      "stale-address",
    ],
    [
      "Repeat workflow",
      "Confirm payment, reload and confirm the completed cart again",
      "1 order",
      0,
    ],
  ];
export const catalog = rows.map(
  ([name, steps, expected, t, signature, requirement], id) => ({
    id,
    name,
    steps,
    expected,
    classification: types[t],
    signature,
    requirement,
    category:
      categories[
        id === 0
          ? 0
          : id <= 5
            ? 1
            : id <= 10
              ? 2
              : id <= 20
                ? 3
                : id <= 25
                  ? 4
                  : 5
      ],
    preconditions:
      "Fresh synthetic shopper, one notebook in cart, checkout open",
    severity: [0, 1, 7].includes(t) ? "High" : "Medium",
    description: steps + ". Check for " + expected + ".",
  }),
);
export const known = [
  ...catalog.flatMap((x) => (x.signature ? [x.signature] : [])),
  "delayed-repeat",
  "mobile-lines",
];
export const engines = ["Playwright", "Selenium"] as const;
export const browsers = ["Chromium", "Firefox", "Edge"] as const;
export const modes = ["Defect", "Corrected"] as const;
export const personas = [
  ["Fast user", 40, 0.8, [1, 2, 4]],
  ["Distracted user", 460, 0.6, [6, 8, 9]],
  ["Beginner user", 600, 0.7, [3, 15, 16]],
  ["Impatient user", 80, 0.9, [1, 22, 25]],
  ["Mobile user", 240, 0.8, [28, 12, 19]],
  ["Slow connection user", 750, 0.9, [22, 23, 25]],
  ["Multitasking user", 350, 0.7, [10, 27, 29]],
] as const;
export const defaults = {
  browser: "Chromium",
  engine: "Playwright",
  mode: "Defect",
  requirements,
};
export const settings = {
  theme: "dark",
  notify: true,
  saveEvidence: true,
  format: "pdf",
  browser: "Chromium",
  engine: "Playwright",
};
export const finished = [
  "passed",
  "failed",
  "inconclusive",
  "unsupported",
  "skipped",
  "cancelled",
];
export const percent = (a: number, b: number) =>
  b ? Math.round((a * 1000) / b) / 10 : null;
export function stats(items: { status: string }[]) {
  const count = (s: string) => items.filter((x) => x.status === s).length;
  const passed = count("passed"),
    failed = count("failed");
  return {
    passed,
    failed,
    score: percent(passed, passed + failed),
    inconclusive: count("inconclusive"),
    skipped: count("skipped"),
    unsupported: count("unsupported"),
    active: count("running") + count("paused") + count("queued"),
  };
}
