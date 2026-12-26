import { z } from "zod";
import { browsers, engines, modes, requirements } from "../shared/catalog";
import { strategies, generate } from "../shared/algorithms";
import { db } from "./db";
export const name = z.string().trim().min(1).max(90);
const scenario = z.int().min(1).max(30);
export const project = z.strictObject({
  name,
  description: z.string().max(500).default(""),
  archived: z.boolean().default(false),
  target: z.literal("DemoMart").default("DemoMart"),
  browser: z.enum(browsers).default("Chromium"),
  engine: z.enum(engines).default("Playwright"),
  mode: z.enum(modes).default("Defect"),
  requirements: z
    .strictObject({
      bengali: z.boolean(),
      date: z.boolean(),
      mixed: z.boolean(),
      mobile: z.boolean(),
    })
    .default(requirements),
});
export const profile = z.strictObject({
  delay: z.int().min(0).max(2000).default(100),
  budget: z.int().min(1).max(10).default(1),
  preferences: z.array(scenario).max(30).default([]),
  probability: z.number().min(0).max(1).default(0.7),
});
export const plan = profile.extend({
  projectId: z.int().positive(),
  target: z.literal("DemoMart").default("DemoMart"),
  ids: z
    .array(scenario)
    .max(30)
    .refine((v) => new Set(v).size === v.length)
    .default([]),
  strategy: z.enum(strategies).default("Custom"),
  seed: z
    .int()
    .min(0)
    .max(2 ** 31 - 1)
    .default(42),
  repeats: z.int().min(1).max(3).default(1),
  speed: z.enum(["0.5", "1", "2"]).default("1"),
  overrides: z.record(z.string().regex(/^[0-9]{1,2}$/), name).default({}),
  persona: name.default("Fast user"),
  mode: z.enum(modes).optional(),
  engine: z.enum(engines).optional(),
  browser: z.enum(browsers).optional(),
  verify: z.int().positive().optional(),
});
export function reject(message: string, status = 400): never {
  throw Object.assign(Error(message), { status });
}
export async function owned(userId: number, id: number) {
  return (
    (await db.project.findFirst({
      where: { userId, id },
      include: { settings: true },
    })) || reject("Project not found", 404)
  );
}
export async function queue(userId: number, body: unknown) {
  const input = plan.parse(body),
    p = await owned(userId, input.projectId);
  if (p.archived) reject("Project is archived");
  const seq = generate(input);
  if (
    !seq.length ||
    seq.some((s) => s.length > 8) ||
    seq.length * input.repeats > 10
  )
    reject("Choose compatible steps, up to 8 actions and 10 runs");
  if (
    input.verify &&
    !(await db.defect.findFirst({
      where: { id: input.verify, projectId: p.id },
    }))
  )
    reject("Unknown defect");
  const prefs = await db.userPreferences.findUnique({ where: { userId } });
  const config = {
    ...input,
    requirements: p.settings!.requirements,
    evidence: (prefs?.settings as any)?.saveEvidence !== false,
  };
  return db.$transaction(
    async (tx) => {
      const active = await tx.simulationRun.count({
        where: {
          project: { userId },
          status: { in: ["queued", "running", "paused"] },
        },
      });
      if (active + seq.length * input.repeats > 30)
        reject("Queue full. Wait for pending runs", 429);
      const rows = [];
      for (let i = 0; i < input.repeats; i++)
        for (const ids of seq) {
          rows.push(
            await tx.simulationRun.create({
              data: {
                projectId: p.id,
                mode: input.mode || p.settings!.mode,
                browser: input.browser || p.settings!.browser,
                engine: input.engine || p.settings!.engine,
                config: { ...config, ids },
              },
            }),
          );
        }
      return rows;
    },
    { isolationLevel: "Serializable" },
  );
}
