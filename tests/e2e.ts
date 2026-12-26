import { strict as assert } from "node:assert";
import { randomUUID } from "node:crypto";
import { db } from "../backend/db";
import { chromium } from "playwright";
import { chromeOptions } from "../automation-engine/browser";
const base = "http://127.0.0.1:" + (process.env.WEB_PORT || 5173);
const browser = await chromium.launch(chromeOptions());
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const email = randomUUID() + "@example.test",
  errors: string[] = [];
page.on("pageerror", (e) => errors.push(e.message));
page.setDefaultTimeout(45000);
try {
  await page.goto(base);
  await page.getByRole("link", { name: "Get started" }).click();
  await page.getByLabel("Name", { exact: true }).fill("QA Researcher");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Qa1" + randomUUID());
  await page.getByRole("button", { name: "Create account" }).click();
  await page.locator("h1").filter({ hasText: "Dashboard" }).waitFor();
  await page.getByRole("link", { name: "New simulation" }).click();
  await page.getByLabel("DemoMart mode").selectOption("Corrected");
  await page
    .getByRole("button", { name: "Run simulation", exact: true })
    .click();
  await page
    .locator("#monitor .badge.passed")
    .first()
    .waitFor({ timeout: 90000 });
  await page.locator("#monitor img").waitFor();
  await page.getByRole("button", { name: "Toggle theme" }).click();
  await page.locator(".shell.light").waitFor();
  await page.getByRole("link", { name: "Report center" }).click();
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "CSV" }).click();
  assert.match((await downloaded).suggestedFilename(), /\.csv$/);
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 844 });
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
    await page.getByRole("button", { name: "Toggle navigation" }).click();
    await page
      .getByRole("link", {
        name: width === 768 ? "Dashboard" : "Simulation lab",
      })
      .click();
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
  }
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL(base + "/");
  assert.deepEqual(errors, []);
  console.log(
    "PASS registration, lab run, screenshot, theme, CSV, responsive navigation, logout",
  );
} finally {
  await browser.close();
  await db.user.deleteMany({ where: { email } });
  await db.$disconnect();
}
