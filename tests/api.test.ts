import { it, beforeAll, afterAll, expect } from "vitest";
import { randomUUID } from "node:crypto";
import request from "supertest";
import { io } from "socket.io-client";
import ExcelJS from "exceljs";
import { app } from "../backend/app";
import { db } from "../backend/db";
import { apiPort, analysis } from "../backend/config";
import { wait } from "../automation-engine/browser";
import { finished } from "../shared/catalog";
import { readFile, unlink } from "node:fs/promises";
const info = {
  name: "Synthetic QA",
  email: randomUUID() + "@example.test",
  password: "A1a" + randomUUID(),
};
const owner = request.agent(app);
let userId = 0,
  projectId = 0,
  cookie = "",
  failedId = 0;
async function run(ids: number[], override: any = {}) {
  const { body } = await owner
    .post("/api/runs")
    .send({ projectId, ids, ...override })
    .expect(202);
  return body[0].id as number;
}
async function complete(id: number) {
  const by = Date.now() + 110000;
  while (Date.now() < by) {
    const row = await db.simulationRun.findUniqueOrThrow({ where: { id } });
    if (finished.includes(row.status)) return row;
    await wait(400);
  }
  throw Error("Worker did not finish run " + id);
}
beforeAll(async () => {
  const result = await owner.post("/api/auth/register").send(info).expect(200);
  userId = result.body.id;
});
afterAll(async () => {
  if (userId) await db.user.delete({ where: { id: userId } });
  await db.$disconnect();
});
it("registers, signs in and protects session data", async () => {
  await request(app).get("/api/me").expect(401);
  const response = await owner.post("/api/auth/login").send(info).expect(200);
  cookie = response.get("set-cookie")![0].split(";")[0];
  expect((await owner.get("/api/me")).body.email).toBe(info.email);
  const row = await db.user.findUniqueOrThrow({ where: { id: userId } });
  expect(row.password).not.toBe(info.password);
});
it("creates an isolated project and workflow", async () => {
  projectId = (
    await owner
      .post("/api/projects")
      .send({ name: "Integration cart" })
      .expect(201)
  ).body.id;
  const outsider = request.agent(app);
  const guest = await outsider.post("/api/auth/guest").send({});
  try {
    await outsider
      .post("/api/runs")
      .send({ projectId, ids: [1] })
      .expect(404);
  } finally {
    await db.user.delete({ where: { id: guest.body.id } });
  }
  await owner
    .post("/api/workflows")
    .send({ name: "Pair", options: { projectId, ids: [11, 1] } })
    .expect(201);
  expect(
    await db.workflowStep.count({ where: { workflow: { projectId } } }),
  ).toBe(2);
});
it("rejects public targets and unexpected URL overrides", async () => {
  await owner
    .post("/api/projects")
    .send({ name: "invalid", target: "https://example.com" })
    .expect(400);
  await owner
    .post("/api/runs")
    .send({ projectId, ids: [1], url: "https://example.com" })
    .expect(400);
});
it("pauses and cancels at a safe boundary", async () => {
  const id = await run([1, 2, 3], { delay: 1500 });
  await owner
    .post("/api/runs/" + id + "/control")
    .send({ control: "pause" })
    .expect(200);
  for (let i = 0; i < 80; i++) {
    if (
      (await db.simulationRun.findUnique({ where: { id } }))?.status ===
      "paused"
    )
      break;
    await wait(250);
  }
  expect((await db.simulationRun.findUnique({ where: { id } }))?.status).toBe(
    "paused",
  );
  await owner
    .post("/api/runs/" + id + "/control")
    .send({ control: "run" })
    .expect(200);
  await owner
    .post("/api/runs/" + id + "/control")
    .send({ control: "stop" })
    .expect(200);
  expect((await complete(id)).status).toBe("cancelled");
});
it("streams worker events and stores same-signature reduction with evidence", async () => {
  const socket = io("http://127.0.0.1:" + apiPort, {
    extraHeaders: { cookie },
    reconnection: false,
    timeout: 15000,
  });
  try {
    await new Promise<void>((resolve, reject) => {
      socket.once("connect", () => resolve());
      socket.once("connect_error", reject);
    });
    const events: number[] = [];
    socket.on("execution", (e) => events.push(e.runId));
    failedId = await run([11, 1]);
    expect((await complete(failedId)).status).toBe("failed");
    const { body } = await owner.get("/api/runs/" + failedId).expect(200);
    expect(body.defectOccurrences[0].minimum.sequence).toEqual([1]);
    expect(body.defectOccurrences[0].minimum.successes).toBe(2);
    expect(body.simulationSteps[1].result.signature).toBe("duplicate-order");
    await owner
      .get("/api/screenshots/" + body.simulationSteps[1].result.screenshot.id)
      .expect(200);
    expect(events).toContain(failedId);
  } finally {
    socket.close();
  }
});
it("runs a real corrected checkout using Selenium", async () => {
  expect(
    (await complete(await run([1], { engine: "Selenium", mode: "Corrected" })))
      .status,
  ).toBe("passed");
});
it("runs Firefox and restores Bengali input in corrected mode", async () => {
  expect(
    (await complete(await run([12], { browser: "Firefox", mode: "Corrected" })))
      .status,
  ).toBe("passed");
});
it("reconciles dashboard totals with MySQL and FastAPI", async () => {
  const { body } = await owner.get("/api/workspace").expect(200);
  expect(body.runs.length).toBe(
    await db.simulationRun.count({ where: { projectId } }),
  );
  const report = await owner.get("/api/analytics").expect(200);
  expect(report.body.score).toBe(66.7);
  expect(report.body.score).toBe(body.stats.score);
  expect((await fetch(analysis + "/health")).ok).toBe(true);
});
for (const format of ["json", "csv", "pdf", "xlsx"])
  it("downloads stored " + format + " results", async () => {
    const response = await owner
      .get("/api/reports/" + format)
      .query({ projectId })
      .buffer(true)
      .parse((res, done) => {
        const chunks: Buffer[] = [];
        res.on("data", (c) => chunks.push(Buffer.from(c)));
        res.on("end", () => done(null, Buffer.concat(chunks)));
      })
      .expect(200);
    expect(response.headers["content-disposition"]).toContain(format);
    if (format === "json")
      expect(JSON.parse(response.body.toString()).records.length).toBe(4);
    if (format === "pdf")
      expect(response.body.subarray(0, 4).toString()).toBe("%PDF");
    if (format === "csv")
      expect(response.body.toString()).toContain("Integration cart");
    if (format === "xlsx") {
      const book = new ExcelJS.Workbook();
      await book.xlsx.load(response.body);
      expect(book.worksheets.length).toBe(7);
      expect(book.getWorksheet("All executions")!.rowCount).toBe(9);
      expect(book.getWorksheet("Summary")!.getCell("C6").result).toBe(2);
    }
  });
it("redeems a local development recovery link only once and invalidates old sessions", async () => {
  if (process.env.SMTP_URL) return;
  await owner.post("/api/auth/forgot").send({ email: info.email }).expect(200);
  const file = ".private/mail/" + userId + ".eml";
  const token = (await readFile(file, "utf8"))
    .replace(/=\r?\n/g, "")
    .match(/token=(?:3D)?([a-f0-9]{64})/)![1];
  await unlink(file);
  const reset = { token, password: "A2z" + randomUUID() };
  await owner.post("/api/auth/reset").send(reset).expect(200);
  await owner.post("/api/auth/reset").send(reset).expect(400);
  await owner.get("/api/me").expect(401);
});
