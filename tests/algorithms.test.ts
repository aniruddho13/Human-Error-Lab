import { it, expect } from "vitest";
import { generate, minimize, compatible } from "../shared/algorithms";
import { catalog, stats, known, percent } from "../shared/catalog";
import { allowed } from "../automation-engine/browser";
import { target } from "../backend/config";
import { plan } from "../backend/plans";
import { csv } from "../reports/generate";
const options = {
  ids: [1, 2, 3, 4],
  budget: 10,
  preferences: [4],
  probability: 0.8,
  seed: 18,
};
it("catalog contains 30 executable mistakes and a control", () => {
  expect(catalog.length).toBe(31);
  expect(known.length).toBe(13);
  for (const [i, s] of catalog.entries()) {
    expect(s.id).toBe(i);
    expect(s.expected).toBeTruthy();
    expect(s.classification).toBeTruthy();
  }
});
it("enumerates compatible pairs and triples in input order", () => {
  expect(generate({ ...options, strategy: "Pairwise" })).toHaveLength(6);
  expect(generate({ ...options, strategy: "Triples" })).toHaveLength(4);
  expect(generate({ ...options, strategy: "Single", budget: 2 })).toEqual([
    [1],
    [2],
  ]);
  expect(compatible([26, 3])).toBe(false);
  expect(compatible([1, 30])).toBe(false);
});
it("uses a deterministic seed and a hard budget", () => {
  const p = { ...options, strategy: "Seeded" as const, budget: 3 };
  expect(generate({ ...p, ids: [] })).toEqual([]);
  expect(generate({ ...p, budget: 100000 })).toEqual([]);
  expect(generate(p)).toEqual(generate(p));
  expect(generate(p)).toHaveLength(3);
  expect(plan.safeParse({ ...p, projectId: 4, budget: 11 }).success).toBe(
    false,
  );
});
it("minimizes the matching signature and verifies it twice", async () => {
  const signature = (a: number[]) =>
    a.includes(28) && a.includes(19) ? "mobile-lines" : "other";
  const m = await minimize(
    [11, 28, 19, 16],
    async (seq) => signature(seq) === "mobile-lines",
  );
  expect(m.sequence).toEqual([28, 19]);
  expect(m.reduction).toBe(50);
  expect(m.successes).toBe(2);
});
it("excludes inconclusive runs and distinguishes no data from zero", () => {
  expect(stats([]).score).toBeNull();
  expect(percent(0, 0)).toBeNull();
  expect(
    stats(
      ["failed", "passed", "skipped", "unsupported", "inconclusive"].map(
        (status) => ({ status }),
      ),
    ).score,
  ).toBe(50);
  expect(stats([{ status: "failed" }]).score).toBe(0);
});
it("accepts only the exact local store origin", () => {
  expect(allowed(target + "/mart/read")).toBe(true);
  expect(allowed("https://example.com/")).toBe(false);
  expect(allowed("http://127.0.0.1:3002")).toBe(false);
});
it("quotes formula-like project names for CSV readers", () => {
  const text = csv([
    {
      id: 1,
      project: { name: "=A1" },
      config: { ids: [1] },
      createdAt: new Date(),
    },
  ] as any);
  expect(text).toContain("'=A1");
});
