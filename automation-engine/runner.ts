import { type SimulationRun } from "@prisma/client";
import { db } from "../backend/db";
import { logger } from "../backend/config";
import { catalog } from "../shared/catalog";
import { minimize } from "../shared/algorithms";
import { act } from "./actions";
import { driver, trial, Unsupported, wait, type Driver } from "./browser";

class Cancel extends Error {}
export async function execute(run: SimulationRun) {
  const start = Date.now(),
    id = run.id,
    cfg = run.config as any;
  let browser: Driver | undefined;
  const log = (message: string, level = "info") =>
    db.executionLog.create({ data: { runId: id, message, level } });
  async function checkpoint() {
    for (;;) {
      if (Date.now() - start > 280000) throw Error("Deadline exceeded");
      const item = await db.simulationRun.findUniqueOrThrow({ where: { id } });
      if (item.control === "stop") throw new Cancel();
      const status = item.control === "pause" ? "paused" : "running";
      await db.simulationRun.update({
        where: { id },
        data: { heartbeat: new Date(), status },
      });
      if (status === "running") return;
      await wait(400);
    }
  }
  async function play(ids: number[], record: boolean) {
    await checkpoint();
    const fixture = await trial({ mode: run.mode });
    const failures = new Map<string, number>();
    let conclusive = 0;
    try {
      await browser!.start(fixture.token);
      for (const [position, num] of ids.entries()) {
        await checkpoint();
        const item = catalog[num],
          before = Date.now();
        if (record) await log("Action " + (position + 1) + " · " + item.name);
        await wait(cfg.delay / Number(cfg.speed));
        await checkpoint();
        const result = await act(
          browser!,
          num,
          fixture.token,
          cfg.requirements,
          ids.slice(0, position),
          cfg.overrides[num],
        );
        if (result.status !== "skipped") conclusive++;
        let resultId = 0;
        if (record) {
          const image = cfg.evidence
            ? new Uint8Array(await browser!.screenshot())
            : undefined;
          const { status, ...fields } = result;
          const step = await db.simulationStep.create({
            data: {
              runId: id,
              scenarioId: num + 1,
              trial: 1,
              position,
              duration: Date.now() - before,
              status,
              result: {
                create: {
                  ...fields,
                  assertions:
                    status === "skipped"
                      ? undefined
                      : {
                          create: {
                            label: item.name,
                            passed: status === "passed",
                          },
                        },
                  screenshot: image ? { create: { image } } : undefined,
                },
              },
            },
            include: { result: true },
          });
          resultId = step.result!.id;
          await log(
            item.name + " · " + status,
            status === "failed" ? "error" : "info",
          );
        }
        if (result.signature) failures.set(result.signature, resultId);
      }
      return { failures, conclusive };
    } finally {
      if (run.engine === "Selenium") await browser!.close();
      await trial({ remove: fixture.id });
    }
  }
  let status = "inconclusive";
  try {
    browser = driver(run.engine, run.browser);
    await log(
      "Opening DemoMart · " +
        run.mode +
        " · " +
        run.engine +
        " / " +
        run.browser,
    );
    const { failures, conclusive } = await play(cfg.ids, true);
    for (const [signature, resultId] of failures) {
      const result = await db.testResult.findUniqueOrThrow({
        where: { id: resultId },
        include: { step: true },
      });
      const defect = await db.defect.upsert({
        where: { projectId_signature: { projectId: run.projectId, signature } },
        create: {
          signature,
          classification: result.classification!,
          severity: catalog[result.step.scenarioId - 1].severity,
          projectId: run.projectId,
        },
        update: { updatedAt: new Date() },
      });
      if (["Resolved", "Verified"].includes(defect.status))
        await db.defect.update({
          where: { id: defect.id },
          data: { status: "Open" },
        });
      const occurrence = await db.defectOccurrence.create({
        data: { defectId: defect.id, runId: id, resultId, sequence: cfg.ids },
      });
      await log("Minimizing " + signature);
      const minimum = await minimize(
        cfg.ids,
        async (sequence, verification) => {
          const { failures } = await play(sequence, false);
          const matched = failures.has(signature);
          await db.reproductionAttempt.create({
            data: {
              occurrenceId: occurrence.id,
              sequence,
              matched,
              verification,
              observed: [...failures.keys()],
            },
          });
          await log(
            (verification ? "Verification" : "Reduction") +
              " [" +
              sequence.join(", ") +
              "] · " +
              (matched ? "matched" : "absent"),
          );
          return matched;
        },
      );
      await db.minimizedSequence.create({
        data: { occurrenceId: occurrence.id, ...minimum },
      });
    }
    await checkpoint();
    status = failures.size
      ? "failed"
      : conclusive === cfg.ids.length
        ? "passed"
        : "skipped";
    if (cfg.verify && status === "passed") {
      const defect = await db.defect.findFirst({
        where: { id: cfg.verify, projectId: run.projectId },
        include: { defectOccurrences: { include: { minimum: true } } },
      });
      if (
        defect?.defectOccurrences.some(
          (o) => String(o.minimum?.sequence || o.sequence) === String(cfg.ids),
        )
      )
        await db.defect.update({
          where: { id: defect.id },
          data: { status: "Verified" },
        });
    }
  } catch (e) {
    if (e instanceof Cancel) status = "cancelled";
    else if (e instanceof Unsupported) status = "unsupported";
    else {
      logger.error(
        {
          run: id,
          error: (e as Error).name,
          stage: (e as Error).message.split("\n")[0].slice(0, 90),
        },
        "Automation infrastructure failure",
      );
      await log(
        "Automation infrastructure failure · check browser, worker and local service availability",
        "error",
      );
    }
  } finally {
    await browser?.close().catch(() => {});
    await db.simulationRun.update({
      where: { id },
      data: { status, finished: new Date(), duration: Date.now() - start },
    });
    await log("Execution " + status);
    const project = await db.project.findUniqueOrThrow({
      where: { id: run.projectId },
    });
    await db.notification.create({
      data: {
        userId: project.userId,
        message: project.name + " · Run #" + id + " " + status,
      },
    });
  }
}
