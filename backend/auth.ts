import express from "express";
import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import nodemailer from "nodemailer";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { db } from "./db";
import { secret } from "./config";
import { defaults } from "../shared/catalog";
import { name, reject } from "./plans";
import { mkdir, writeFile } from "node:fs/promises";
const key = secret("JWT_SECRET"),
  email = z
    .email()
    .max(180)
    .transform((v) => v.toLowerCase());
const password = z
  .string()
  .min(10)
  .regex(/[a-z]/)
  .regex(/[A-Z]/)
  .regex(/\d/)
  .refine((p) => Buffer.byteLength(p) <= 72, "Maximum 72 bytes");
const credentials = z.object({ email, password: z.string().min(1).max(100) });
const hash = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export async function identify(token?: string) {
  try {
    const { id, version } = jwt.verify(token || "", key, {
      algorithms: ["HS256"],
    }) as any;
    const user = await db.user.findFirst({
      where: { id, version },
      select: { id: true, name: true, email: true },
    });
    if (user) return user;
  } catch {
    /* invalid or expired session */
  }
  return null;
}
function sign(res: express.Response, u: { id: number; version: number }) {
  res.cookie(
    "lab_session",
    jwt.sign({ id: u.id, version: u.version }, key, { expiresIn: "8h" }),
    {
      httpOnly: true,
      sameSite: "strict",
      path: "/",
      secure: process.env.SECURE_COOKIE === "1",
      maxAge: 8 * 3600000,
    },
  );
  res.json({ id: u.id });
}
export const auth = express.Router();
auth.use(rateLimit({ windowMs: 60000, limit: 30 }));
auth.post("/login", async (req, res) => {
  const data = credentials.parse(req.body);
  const user = await db.user.findUnique({ where: { email: data.email } });
  if (!user || !(await bcrypt.compare(data.password, user.password)))
    reject("Incorrect email or password", 401);
  sign(res, user);
});
auth.post(["/register", "/guest"], async (req, res) => {
  const guest = req.path === "/guest";
  const input = guest
    ? {
        name: "Guest researcher",
        email: randomBytes(12).toString("hex") + "@guest.test",
        password: randomBytes(32).toString("hex"),
      }
    : z.object({ name, email, password }).parse(req.body);
  if (!guest && input.email.endsWith("@guest.test")) reject("Reserved domain");
  const user = await db.user.create({
    data: {
      ...input,
      password: await bcrypt.hash(input.password, 12),
      projects: {
        create: {
          name: "DemoMart Checkout",
          description: "Disposable test store",
          settings: { create: defaults },
        },
      },
    },
  });
  sign(res, user);
});
auth.post("/forgot", async (req, res) => {
  const address = email.parse(req.body.email);
  const user = await db.user.findUnique({ where: { email: address } });
  if (user && !user.email.endsWith("@guest.test")) {
    const token = randomBytes(32).toString("hex");
    await db.user.update({
      where: { id: user.id },
      data: { resetHash: hash(token), expires: new Date(Date.now() + 900000) },
    });
    const origin =
      process.env.WEB_ORIGIN ||
      "http://localhost:" + (process.env.WEB_PORT || 5173);
    const text =
      "Use this one-time link within 15 minutes to reset your HumanErrorLab password.\n" +
      origin +
      "/reset?token=" +
      token;
    const transport = process.env.SMTP_URL
      ? nodemailer.createTransport(process.env.SMTP_URL)
      : nodemailer.createTransport({ streamTransport: true, buffer: true });
    const mail = await transport.sendMail({
      from: "lab@humanerror.test",
      to: address,
      subject: "Reset your lab password",
      text,
    });
    if (!process.env.SMTP_URL) {
      await mkdir(".private/mail", { recursive: true, mode: 0o700 });
      await writeFile(".private/mail/" + user.id + ".eml", mail.message, {
        mode: 0o600,
      });
    }
  }
  res.json({ ok: true });
});
auth.post("/reset", async (req, res) => {
  const data = z
    .object({ password, token: z.string().length(64) })
    .parse(req.body);
  const updated = await db.user.updateMany({
    where: { resetHash: hash(data.token), expires: { gt: new Date() } },
    data: {
      password: await bcrypt.hash(data.password, 12),
      resetHash: null,
      expires: null,
      version: { increment: 1 },
    },
  });
  if (!updated.count) reject("Invalid or expired link");
  res.json({ ok: true });
});
