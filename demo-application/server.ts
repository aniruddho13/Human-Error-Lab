import express from "express";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { z } from "zod";
import { create, change, pool, init } from "./store";
import { bind, demoPort, secret, logger } from "../backend/config";
const app = express(),
  key = secret("DEMO_KEY");
await init();
app.use(express.json({ limit: "8kb" }), cookieParser(), (_req, res, next) => {
  res.set(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  );
  next();
});
app.get("/health", async (_, res) => {
  await pool.query("SELECT 1");
  res.json({ ok: true });
});
app.use("/mart", rateLimit({ windowMs: 60000, limit: 1800 }));
const session = (res: express.Response, id: string) =>
  res.cookie("shopper", jwt.sign({ id }, key, { expiresIn: "4h" }), {
    httpOnly: true,
    sameSite: "strict",
    path: "/",
  });
app.post("/mart/trial", async (req, res) => {
  if (req.get("x-demo-key") !== key) return res.sendStatus(403);
  if (req.body.remove) {
    await pool.execute("DELETE FROM shoppers WHERE id=? AND email IS NULL", [
      z.string().uuid().parse(req.body.remove),
    ]);
    return res.json({ ok: true });
  }
  const id = await create(z.enum(["Defect", "Corrected"]).parse(req.body.mode));
  res.json({ id, token: jwt.sign({ id }, key, { expiresIn: "15m" }) });
});
app.post(
  "/mart/auth",
  rateLimit({ windowMs: 60000, limit: 25 }),
  async (req, res) => {
    const { email, password, register } = z
      .object({
        email: z.email().endsWith(".test").max(150),
        password: z.string().min(8).max(64),
        register: z.boolean(),
      })
      .parse(req.body);
    let id: string;
    if (register)
      id = await create("Corrected", email, await bcrypt.hash(password, 10));
    else {
      const [rows] = await pool.execute<any[]>(
        "SELECT id,password FROM shoppers WHERE email=?",
        [email],
      );
      if (!rows[0] || !(await bcrypt.compare(password, rows[0].password)))
        return res.sendStatus(401);
      id = rows[0].id;
    }
    session(res, id);
    res.json({ ok: true });
  },
);
app.post("/mart/:action", async (req, res) => {
  if (!req.is("json")) return res.sendStatus(400);
  const action = req.params.action;
  if (action === "logout") {
    res.clearCookie("shopper");
    return res.json({ ok: true });
  }
  let id = "";
  try {
    id = (jwt.verify(req.cookies.shopper, key) as any).id;
  } catch {
    if (action !== "read") return res.sendStatus(401);
  }
  if (!id) {
    id = await create("Defect");
    session(res, id);
  }
  const { text, version, item, slow } = z
    .object({
      text: z.string().max(300).default(""),
      version: z.number().int().default(0),
      item: z.number().int().min(0).max(50).default(0),
      slow: z.boolean().default(false),
    })
    .parse(req.body);
  if (action === "estimate" || slow)
    await new Promise((r) => setTimeout(r, 350));
  res.json(await change(id, action, text, version, item, slow));
});
app.use(express.static("demo-application/dist"));
app.use(
  (
    _err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) =>
    res
      .status(400)
      .json({ error: "Check synthetic details or reset the session" }),
);
const server = app.listen(demoPort, bind, () => logger.info("DemoMart ready"));
process.on("SIGTERM", () => server.close(() => pool.end()));
