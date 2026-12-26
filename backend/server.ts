import { createServer } from "node:http";
import { Server } from "socket.io";
import { app } from "./app";
import { db } from "./db";
import { apiPort, bind, logger } from "./config";
import { identify } from "./auth";
const http = createServer(app),
  io = new Server(http);
io.use(async (socket, next) => {
  const token = socket.handshake.headers.cookie?.match(
    /(?:^|; )lab_session=([^;]+)/,
  )?.[1];
  const user = await identify(token);
  if (!user) return next(Error("Authentication required"));
  socket.data.userId = user.id;
  socket.data.token = token;
  next();
});
io.on("connection", (socket) => {
  socket.join("user-" + socket.data.userId);
  const timer = setInterval(async () => {
    if (!(await identify(socket.data.token))) socket.disconnect(true);
  }, 15000);
  socket.on("disconnect", () => clearInterval(timer));
});
let cursor =
  (await db.executionLog.findFirst({ orderBy: { id: "desc" } }))?.id || 0;
let polling = false;
const timer = setInterval(async () => {
  if (!io.engine.clientsCount || polling) return;
  polling = true;
  try {
    const events = await db.executionLog.findMany({
      where: { id: { gt: cursor } },
      take: 200,
      orderBy: { id: "asc" },
      include: { run: { select: { project: { select: { userId: true } } } } },
    });
    for (const { run, ...event } of events) {
      cursor = event.id;
      io.to("user-" + run.project.userId).emit("execution", event);
    }
  } catch {
    logger.warn("Event feed unavailable");
  } finally {
    polling = false;
  }
}, 400);
http.listen(apiPort, bind, () => logger.info({ apiPort }, "Lab API online"));
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, async () => {
    clearInterval(timer);
    await io.close();
    await db.$disconnect();
  });
