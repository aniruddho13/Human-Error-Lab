import { db } from "../backend/db";
import { logger } from "../backend/config";
import { execute } from "./runner";
import { wait } from "./browser";
import { writeFileSync, mkdirSync } from "node:fs";
let stop = false,
  current = 0;
mkdirSync(".private", { recursive: true });
const pulse = () => writeFileSync(".private/worker", String(Date.now()));
pulse();
const timer = setInterval(pulse, 5000);
async function shutdown() {
  stop = true;
  if (current)
    await db.simulationRun.updateMany({
      where: { id: current },
      data: { control: "stop" },
    });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
logger.info("Worker ready");
while (!stop) {
  try {
    await db.simulationRun.updateMany({
      where: {
        status: { in: ["running", "paused"] },
        heartbeat: { lt: new Date(Date.now() - 330000) },
      },
      data: { status: "inconclusive", finished: new Date() },
    });
    const r = await db.simulationRun.findFirst({
      where: { status: "queued" },
      orderBy: { id: "asc" },
    });
    if (!r) {
      await wait(650);
      continue;
    }
    const claim = await db.simulationRun.updateMany({
      where: { id: r.id, status: "queued" },
      data: { status: "running", started: new Date(), heartbeat: new Date() },
    });
    if (!claim.count) continue;
    current = r.id;
    const limit = setTimeout(() => {
      logger.error({ run: current }, "Watchdog timeout");
      process.exit(1);
    }, 310000);
    try {
      await execute(r);
    } finally {
      clearTimeout(limit);
      current = 0;
    }
  } catch (e) {
    logger.error({ error: (e as Error).name }, "Worker unavailable");
    await wait(1500);
  }
}
clearInterval(timer);
await db.$disconnect();
