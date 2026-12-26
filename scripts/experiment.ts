import { db } from "../backend/db";
import { queue } from "../backend/plans";
import { wait } from "../automation-engine/browser";
import { finished, known, percent } from "../shared/catalog";
import { writeFileSync, mkdirSync } from "node:fs";
const user = await db.user.findUniqueOrThrow({
  where: { email: "researcher@lab.test" },
});
const project = await db.project.create({
  data: {
    description: "Controlled A, B and C comparison",
    name: "Checkout study " + new Date().toISOString().slice(0, 16),
    userId: user.id,
    settings: {
      create: {
        engine: "Playwright",
        browser: "Chromium",
        mode: "Defect",
        requirements: { mobile: true, date: true, mixed: true, bengali: true },
      },
    },
  },
});
const groups = [
  {
    label: "Normal",
    plans: Array.from({ length: 6 }, () => [] as number[]),
    truth: [[], [], [], [], [], []],
  },
  {
    label: "Individual",
    plans: [[1], [8], [19], [28], [22], [30]],
    truth: [["duplicate-order"], ["refresh-draft"], [], [], [], []],
  },
  {
    label: "Combined",
    plans: [
      [11, 1],
      [11, 8],
      [11, 28, 19],
      [22, 30],
      [28, 11],
      [22, 19],
    ],
    truth: [
      ["duplicate-order"],
      ["refresh-draft"],
      ["mobile-lines"],
      ["delayed-repeat"],
      [],
      [],
    ],
  },
];
const outputs: Array<
  (typeof groups)[number] & {
    ids: number[];
    found: string[][];
    distinct: string[];
    falsePositives: number;
    total: number;
    detected: number | null;
    duration: number;
    reproduction: number | null;
    attempts: number;
    successes: number;
    reduction: number | null;
  }
> = [];
for (const group of groups) {
  const ids = [];
  for (const actions of group.plans) {
    const [row] = await queue(user.id, {
      projectId: project.id,
      ids: actions,
      strategy: actions.length ? "Custom" : "Baseline",
      delay: 40,
    });
    ids.push(row.id);
  }
  console.log(group.label, ids);
  const deadline = Date.now() + 2000000;
  while (
    await db.simulationRun.count({
      where: { id: { in: ids }, status: { notIn: finished } },
    })
  ) {
    if (Date.now() > deadline)
      throw Error("Start npm run worker and check service health");
    await wait(1200);
  }
  const rows = await db.simulationRun.findMany({
    where: { id: { in: ids } },
    orderBy: { id: "asc" },
    include: {
      defectOccurrences: { include: { minimum: true, defect: true } },
    },
  });
  if (rows.some((r) => !["passed", "failed"].includes(r.status)))
    throw Error("Inconclusive cohort " + ids);
  const found = rows.map((r) =>
    r.defectOccurrences.map((o) => o.defect.signature),
  );
  const distinct = [...new Set(found.flat())];
  const falsePositives = found.reduce(
    (a, x, i) => a + x.filter((s) => !group.truth[i].includes(s)).length,
    0,
  );
  const mins = rows.flatMap((r) => r.defectOccurrences.map((o) => o.minimum!));
  const attempts = mins.reduce((a, m) => a + m.attempts, 0),
    successes = mins.reduce((a, m) => a + m.successes, 0);
  outputs.push({
    ...group,
    ids,
    found,
    distinct,
    falsePositives,
    total: rows.length,
    detected: percent(
      distinct.filter((s) => known.includes(s)).length,
      known.length,
    ),
    duration: rows.reduce((a, r) => a + r.duration, 0),
    reproduction: percent(successes, attempts),
    attempts,
    successes,
    reduction: mins.length
      ? Math.round(
          (mins.reduce((a, m) => a + m.reduction, 0) * 10) / mins.length,
        ) / 10
      : null,
  });
  console.log("complete", outputs.at(-1));
}
const gain = outputs[2].distinct.filter(
  (x) => !outputs[1].distinct.includes(x),
);
mkdirSync("reports/output", { recursive: true });
writeFileSync(
  "reports/output/experiment.json",
  JSON.stringify({ known, outputs, gain }, null, 2),
);
const columns = outputs.map(
  (o) =>
    "| " +
    [
      o.label,
      o.total,
      o.distinct.length,
      o.detected + "%",
      o.falsePositives,
      (o.duration / 1000).toFixed(2),
      (o.reproduction ?? "—") +
        (o.attempts ? "% (" + o.successes + "/" + o.attempts + ")" : ""),
      o.reduction === null ? "—" : o.reduction + "%",
    ].join(" | ") +
    " |",
);
const chart = (key: "duration" | "distinct") =>
  '\n\n```mermaid\nxychart-beta\n  title "' +
  (key === "duration"
    ? "Cumulative worker time in milliseconds"
    : "Distinct signatures") +
  '"\n  x-axis [Normal, Individual, Combined]\n  bar [' +
  outputs
    .map((o) => (key === "distinct" ? o.distinct.length : o.duration))
    .join(", ") +
  "]\n```";
const markdown = [
  "# Checkout experiment",
  "Observed " +
    new Date().toISOString() +
    ". Playwright, Chromium, DemoMart defect mode, MySQL 8.4. Each arm has six independent carts. Each execution includes startup, assertions, evidence and any reduction or verification work. Queue time is excluded.",
  "| Approach | Runs | Defects | Detection | False positives | Seconds | Verified | Mean reduction |\n|---|---:|---:|---:|---:|---:|---:|---:|\n" +
    columns.join("\n"),
  "Combination gain = " +
    gain.length +
    " (" +
    gain.join(", ") +
    "). Detection uses all " +
    known.length +
    " seeded signatures, including signatures outside this small sample. A dash means there was no failure to replay. False positives count findings outside the predeclared expected set for that trial.",
  "## Observed traces",
  ...outputs.map(
    (o) =>
      "### " +
      o.label +
      "\n\n" +
      o.ids
        .map(
          (id, i) =>
            "- Run " +
            id +
            " · " +
            (o.plans[i].join(" → ") || "baseline") +
            " · " +
            (o.found[i].join(", ") || "no failure"),
        )
        .join("\n"),
  ),
  chart("distinct"),
  chart("duration"),
  "The combinations were selected to exercise planted faults. Equal run counts do not equalize action counts. This is a functional demonstration, with no claim of statistical significance or effectiveness on other sites.",
].join("\n\n");
writeFileSync(
  process.argv.includes("--document")
    ? "documentation/EXPERIMENT_RESULTS.md"
    : "reports/output/experiment.md",
  markdown,
);
await db.$disconnect();
