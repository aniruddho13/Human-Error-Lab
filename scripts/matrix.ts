import { driver, trial } from "../automation-engine/browser";
import { act } from "../automation-engine/actions";
import { catalog, requirements } from "../shared/catalog";
import assert from "node:assert/strict";
const engine = process.argv[2] || "Playwright";
const browser = process.argv[3] || "Chromium";
const d = driver(engine, browser);
const failures = [];
try {
  for (const mode of ["Corrected", "Defect"]) {
    for (const { id, signature } of catalog) {
      const fixture = await trial({ mode });
      try {
        await d.start(fixture.token);
        const result = await act(d, id, fixture.token, requirements, []);
        console.log(mode, id, result.status, result.actual);
        assert.equal(
          result.status,
          mode === "Defect" && signature ? "failed" : "passed",
        );
      } catch (err) {
        console.error("Error", mode, id, String(err));
        failures.push([mode, id]);
      } finally {
        if (engine === "Selenium") await d.close();
        await trial({ remove: fixture.id });
      }
    }
  }
} finally {
  await d.close();
}
assert.deepEqual(failures, []);
