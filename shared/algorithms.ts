export const strategies = [
  "Single",
  "Pairwise",
  "Triples",
  "Custom",
  "Seeded",
  "Baseline",
] as const;
export type Plan = {
  ids: number[];
  strategy: (typeof strategies)[number];
  budget: number;
  seed: number;
  preferences: number[];
  probability: number;
};
// These actions consume the same cart or change the shopper's session.
const payments = [0, 1, 25, 30];
export function compatible(ids: number[]) {
  return (
    new Set(ids).size === ids.length &&
    ids.filter((i) => payments.includes(i)).length <= 1 &&
    !ids.slice(0, -1).includes(26) &&
    !(ids.includes(0) && ids.length > 1) &&
    !(ids.includes(9) && (ids.includes(24) || ids.includes(10)))
  );
}
export function generate(p: Plan) {
  const { ids, strategy, budget } = p;
  if (strategy === "Baseline") return [[0]];
  if (!ids.length || !Number.isInteger(budget) || budget < 1 || budget > 10)
    return [];
  if (strategy === "Custom") return compatible(ids) && ids.length ? [ids] : [];
  let state = p.seed >>> 0;
  const random = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const plans: number[][] = [];
  const n = strategy === "Single" ? 1 : strategy === "Pairwise" ? 2 : 3;
  if (strategy === "Seeded") {
    for (let i = 0; i < budget * 20 && plans.length < budget; i++) {
      const pool = [...ids],
        seq: number[] = [];
      const k = 1 + Math.floor(random() * Math.min(3, pool.length));
      while (seq.length < k) {
        const preferred = pool.filter((x) => p.preferences.includes(x));
        const choices =
          preferred.length && random() < p.probability ? preferred : pool;
        const pick = choices[Math.floor(random() * choices.length)];
        seq.push(pick);
        pool.splice(pool.indexOf(pick), 1);
      }
      if (compatible(seq) && !plans.some((x) => String(x) === String(seq)))
        plans.push(seq);
    }
  } else {
    function build(start: number, acc: number[]) {
      if (acc.length === n) {
        plans.push(acc);
        return;
      }
      for (let i = start; i < ids.length && plans.length < budget; i++) {
        const next = [...acc, ids[i]];
        if (compatible(next)) build(i + 1, next);
      }
    }
    build(0, []);
  }
  return plans;
}
// Preserve the setup outside the candidate. Only a matching signature counts.
export async function minimize(
  original: number[],
  matches: (ids: number[], verify: boolean) => Promise<boolean>,
) {
  let seq = original.slice(),
    granularity = 2,
    trials = 0;
  while (seq.length > 1 && trials < 10) {
    const chunk = Math.ceil(seq.length / granularity);
    let changed = false;
    for (let i = 0; i < seq.length && trials < 10; i += chunk) {
      const candidate = seq.filter((_, j) => j < i || j >= i + chunk);
      if (!candidate.length) continue;
      trials++;
      if (await matches(candidate, false)) {
        seq = candidate;
        granularity = 2;
        changed = true;
        break;
      }
    }
    if (!changed) {
      if (granularity >= seq.length) break;
      granularity = Math.min(seq.length, granularity * 2);
    }
  }
  let successes = 0;
  for (let i = 0; i < 2; i++) if (await matches(seq, true)) successes++;
  return {
    sequence: seq,
    removed: original.filter((id) => !seq.includes(id)),
    reduction: (100 * (original.length - seq.length)) / original.length,
    attempts: 2,
    successes,
  };
}
