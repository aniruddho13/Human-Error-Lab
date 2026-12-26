import express from "express";
import { z } from "zod";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import cookieParser from "cookie-parser";
import { logger } from "./config";
import { db } from "./db";
import { auth, identify } from "./auth";
import {
  name as titleSchema,
  owned,
  plan,
  profile,
  project,
  queue,
  reject,
} from "./plans";
import { snapshot, runs, includeRun, analyze } from "./read";
import { catalog, browsers, engines, finished } from "../shared/catalog";
import { download } from "../reports/generate";
export const app = express();
app.use(
  helmet(),
  cookieParser(),
  express.json({ limit: "32kb" }),
  rateLimit({ windowMs: 60000, limit: 500 }),
);
app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  if (
    ["POST", "PUT", "PATCH", "DELETE"].includes(req.method) &&
    !req.is("application/json")
  )
    return res.status(415).json({ error: "JSON required" });
  next();
});
app.get(["/health", "/api/health"], async (_, res) => {
  await db.$queryRaw`SELECT 1`;
  res.json({ ok: true });
});
app.get("/api/openapi.json", (_, res) =>
  res.sendFile("documentation/openapi.json", { root: process.cwd() }),
);
app.use("/api/auth", auth);
const api = express.Router();
app.use("/api", api);
api.use(async (req, res, next) => {
  const user = await identify(req.cookies.lab_session);
  if (!user) return res.status(401).json({ error: "Sign in first" });
  res.locals.user = user;
  res.locals.uid = user.id;
  next();
});
const id = (req: express.Request) =>
  z.coerce.number().int().positive().parse(req.params.id);
api.get("/me", (_, res) => res.json(res.locals.user));
api.get("/workspace", async (_, res) =>
  res.json(await snapshot(res.locals.user)),
);
api.post("/logout", async (_, res) => {
  await db.user.update({
    where: { id: res.locals.uid },
    data: { version: { increment: 1 } },
  });
  res.clearCookie("lab_session");
  res.json({ ok: true });
});
api.put("/settings", async (req, res) => {
  const { name: display, ...settings } = z
    .strictObject({
      name: titleSchema,
      theme: z.enum(["dark", "light"]),
      notify: z.boolean(),
      saveEvidence: z.boolean(),
      format: z.enum(["pdf", "json", "xlsx", "csv"]),
      engine: z.enum(engines),
      browser: z.enum(browsers),
    })
    .parse(req.body);
  await db.user.update({
    where: { id: res.locals.uid },
    data: {
      name: display,
      preferences: { upsert: { create: { settings }, update: { settings } } },
    },
  });
  res.json(settings);
});
api.post("/notifications/read", async (_, res) =>
  res.json(
    await db.notification.updateMany({
      where: { userId: res.locals.uid },
      data: { seen: true },
    }),
  ),
);
api.get("/scenarios", (_, res) => res.json(catalog.slice(1)));
api.get("/projects", async (_, res) =>
  res.json(
    await db.project.findMany({
      where: { userId: res.locals.uid },
      include: { settings: true },
    }),
  ),
);
api.post("/projects", async (req, res) => {
  const { name, description, archived, ...settings } = project.parse(req.body);
  res
    .status(201)
    .json(
      await db.project.create({
        data: {
          userId: res.locals.uid,
          name,
          description,
          archived,
          settings: { create: settings },
        },
      }),
    );
});
api.put("/projects/:id", async (req, res) => {
  const p = await owned(res.locals.uid, id(req));
  const { name, description, archived, ...settings } = project.parse(req.body);
  res.json(
    await db.project.update({
      where: { id: p.id },
      data: { name, description, archived, settings: { update: settings } },
    }),
  );
});
api.delete("/projects/:id", async (req, res) => {
  const p = await owned(res.locals.uid, id(req));
  if (req.body.confirm !== p.name) reject("Confirm the project name");
  if (
    await db.simulationRun.count({
      where: { projectId: p.id, status: { notIn: finished } },
    })
  )
    reject("Stop active runs first", 409);
  res.json(await db.project.delete({ where: { id: p.id } }));
});
api.post("/workflows", async (req, res) => {
  const { name, options } = z
    .object({ name: titleSchema, options: plan })
    .parse(req.body);
  await owned(res.locals.uid, options.projectId);
  res
    .status(201)
    .json(
      await db.workflow.create({
        data: {
          projectId: options.projectId,
          name,
          options,
          workflowSteps: {
            create: options.ids.map((i, position) => ({
              scenarioId: i + 1,
              position,
            })),
          },
        },
      }),
    );
});
api.delete("/workflows/:id", async (req, res) =>
  res.json(
    await db.workflow.deleteMany({
      where: { project: { userId: res.locals.uid }, id: id(req) },
    }),
  ),
);
api.put("/profiles", async (req, res) => {
  const { name, options } = z
    .object({ name: titleSchema, options: profile })
    .parse(req.body);
  const userId = res.locals.uid;
  res.json(
    await db.simulationProfile.upsert({
      where: { userId_name: { userId, name } },
      create: { userId, name, options },
      update: { options },
    }),
  );
});
api.post("/runs", rateLimit({ windowMs: 60000, limit: 24 }), async (req, res) =>
  res.status(202).json(await queue(res.locals.uid, req.body)),
);
api.get("/runs", async (req, res) =>
  res.json(await runs(res.locals.uid, req.query)),
);
api.get("/runs/:id", async (req, res) => {
  const r = await db.simulationRun.findFirst({
    where: { id: id(req), project: { userId: res.locals.uid } },
    include: { ...includeRun, executionLogs: { orderBy: { id: "asc" } } },
  });
  if (!r) reject("Execution not found", 404);
  res.json(r);
});
api.post("/runs/:id/control", async (req, res) => {
  const control = z.enum(["stop", "pause", "run"]).parse(req.body.control);
  const where = { id: id(req), project: { userId: res.locals.uid } };
  if (control === "stop") {
    const c = await db.simulationRun.updateMany({
      where: { ...where, status: "queued" },
      data: { control, status: "cancelled", finished: new Date() },
    });
    if (c.count) return res.json(c);
  }
  const c = await db.simulationRun.updateMany({
    where: { ...where, status: { in: ["running", "paused", "queued"] } },
    data: { control },
  });
  if (!c.count) reject("Execution has ended or is unavailable", 409);
  res.json(c);
});
api.get("/screenshots/:id", async (req, res) => {
  const s = await db.screenshot.findFirst({
    where: {
      id: id(req),
      result: { step: { run: { project: { userId: res.locals.uid } } } },
    },
  });
  if (!s) reject("Evidence unavailable", 404);
  res.type("png").send(Buffer.from(s.image));
});
api.get("/defects", async (_, res) =>
  res.json(
    await db.defect.findMany({
      where: { project: { userId: res.locals.uid } },
    }),
  ),
);
api.patch("/defects/:id", async (req, res) => {
  const data = z
    .strictObject({
      severity: z.enum(["Low", "Medium", "High", "Critical"]).optional(),
      status: z.enum(["Open", "Investigating", "Resolved"]).optional(),
      note: z.string().trim().min(1).max(1200).optional(),
    })
    .parse(req.body);
  const defect = await db.defect.findFirst({
    where: { id: id(req), project: { userId: res.locals.uid } },
  });
  if (!defect) reject("Defect not found", 404);
  const { note, ...other } = data;
  res.json(
    await db.defect.update({
      where: { id: defect.id },
      data: {
        ...other,
        defectComments: note
          ? { create: { userId: res.locals.uid, body: note } }
          : undefined,
      },
    }),
  );
});
api.get("/analytics", async (_, res) =>
  res.json(await analyze(await runs(res.locals.uid, {}, true))),
);
api.get(
  "/reports/:format",
  rateLimit({ windowMs: 60000, limit: 12 }),
  download,
);
app.use((_req, res) => res.status(404).json({ error: "Unknown endpoint" }));
app.use(
  (
    e: any,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    if (e instanceof z.ZodError)
      return res
        .status(400)
        .json({
          error: e.issues
            .map((i) => i.path.join(".") + " " + i.message)
            .join(", "),
        });
    if (e.code === "P2002")
      return res.status(409).json({ error: "Already exists" });
    if (e.status && e.status < 500)
      return res
        .status(e.status)
        .json({ error: e.type ? "Invalid request" : e.message });
    logger.error({ code: e.code, error: e.name }, "Request failed");
    res.status(500).json({ error: "Request failed. Check service logs." });
  },
);
