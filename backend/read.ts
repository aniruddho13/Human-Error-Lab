import { db } from "./db";
import { analysis } from "./config";
import { settings, stats } from "../shared/catalog";
import { capabilities } from "../automation-engine/browser";
import { z } from "zod";
export const includeRun = {
  project: { select: { name: true } },
  simulationSteps: {
    orderBy: { position: "asc" as const },
    include: {
      result: {
        include: { assertions: true, screenshot: { select: { id: true } } },
      },
    },
  },
  defectOccurrences: { include: { defect: true, minimum: true } },
};
export const filter = z.object({
  projectId: z.coerce.number().int().positive().optional(),
  browser: z.string().max(30).optional(),
  severity: z.string().max(20).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  status: z.string().max(20).optional(),
  q: z.string().max(80).optional(),
  sort: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().positive().max(5000).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(100),
});
export async function runs(userId: number, params: unknown, all = false) {
  const f = filter.parse(params);
  return db.simulationRun.findMany({
    where: {
      project: { userId, name: { contains: f.q } },
      projectId: f.projectId,
      browser: f.browser,
      status: f.status,
      defectOccurrences: f.severity
        ? { some: { defect: { severity: f.severity } } }
        : undefined,
      createdAt: {
        gte: f.from ? new Date(f.from) : undefined,
        lt: f.to ? new Date(Date.parse(f.to) + 86400000) : undefined,
      },
    },
    include: includeRun,
    orderBy: { id: f.sort },
    take: all ? 10000 : f.limit,
    skip: all ? 0 : (f.page - 1) * f.limit,
  });
}
export type Rows = Awaited<ReturnType<typeof runs>>;
export async function analyze(rows: Rows) {
  const data = rows.map((r) => ({
    id: r.id,
    status: r.status,
    engine: r.engine,
    browser: r.browser,
    duration: r.duration,
    ids: (r.config as any).ids,
    findings: r.defectOccurrences.map((o) => ({
      signature: o.defect.signature,
      classification: o.defect.classification,
      attempts: o.minimum?.attempts || 0,
      successes: o.minimum?.successes || 0,
      reduction: o.minimum?.reduction,
    })),
  }));
  try {
    const response = await fetch(analysis + "/analyze", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ runs: data }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw Error();
    const result = (await response.json()) as any;
    if (result.clusters.available) {
      const groups = result.clusters.groups as {
        runId: number;
        signature: string;
        label: number;
      }[];
      const existing = await db.failureCluster.findMany({
        where: { runId: { in: rows.map((r) => r.id) } },
      });
      const changed = groups.filter(
        (v) =>
          !existing.some(
            (x) =>
              x.runId === v.runId &&
              x.signature === v.signature &&
              x.label === v.label,
          ),
      );
      if (changed.length)
        await db.$transaction(
          changed.map((v) =>
            db.failureCluster.upsert({
              where: {
                runId_signature: { runId: v.runId, signature: v.signature },
              },
              create: v,
              update: { label: v.label },
            }),
          ),
        );
    }
    return result;
  } catch {
    return {
      degraded: true,
      message:
        "Analysis service unavailable. Stored results remain accessible.",
    };
  }
}
export async function snapshot(user: {
  id: number;
  name: string;
  email: string;
}) {
  const userId = user.id;
  const [projects, records, defects, preferences, profiles, notifications] =
    await Promise.all([
      db.project.findMany({
        where: { userId },
        include: {
          settings: true,
          workflows: {
            include: { workflowSteps: { orderBy: { position: "asc" } } },
          },
        },
        orderBy: { id: "desc" },
      }),
      runs(userId, {}, true),
      db.defect.findMany({
        where: { project: { userId } },
        orderBy: { updatedAt: "desc" },
        include: {
          defectComments: true,
          defectOccurrences: {
            include: { minimum: true, reproductionAttempts: true },
            orderBy: { id: "desc" },
          },
        },
      }),
      db.userPreferences.findUnique({ where: { userId } }),
      db.simulationProfile.findMany({ where: { userId } }),
      db.notification.findMany({
        where: { userId },
        take: 20,
        orderBy: { id: "desc" },
      }),
    ]);
  return {
    user,
    projects,
    runs: records,
    stats: stats(records),
    defects,
    settings: { ...settings, ...(preferences?.settings as object) },
    profiles,
    notifications,
    capabilities: capabilities(),
  };
}
