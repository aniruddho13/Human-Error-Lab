import type { Request, Response } from "express";
import { z } from "zod";
import ExcelJS from "exceljs";
import { chromium } from "playwright";
import { db } from "../backend/db";
import { runs, filter, type Rows } from "../backend/read";
import { reject } from "../backend/plans";
import { catalog, stats } from "../shared/catalog";
import { chromeOptions } from "../automation-engine/browser";
import { readFileSync } from "node:fs";
const esc = (v: unknown) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const desc = (seq: any) =>
  seq.map((id: number) => catalog[id].name).join(" → ");
const header = [
  "Run",
  "Project",
  "Status",
  "Mode",
  "Browser",
  "Engine",
  "Duration (ms)",
  "Created (UTC)",
  "Sequence",
];
const values = (r: Rows[number]) => [
  r.id,
  r.project.name,
  r.status,
  r.mode,
  r.browser,
  r.engine,
  r.duration,
  r.createdAt.toISOString(),
  desc((r.config as any).ids),
];
export function csv(rows: Rows) {
  return [header, ...rows.map(values)]
    .map((row) =>
      row
        .map((v) => {
          const s = String(v);
          return (
            '"' +
            (/^[\s]*[=+@-]/.test(s) ? "'" : "") +
            s.replaceAll('"', '""') +
            '"'
          );
        })
        .join(","),
    )
    .join("\r\n");
}
async function excel(rows: Rows) {
  const book = new ExcelJS.Workbook(),
    s = stats(rows);
  function sheet(title: string, head: string[], records: any[][]) {
    const ws = book.addWorksheet(title, {
      views: [{ showGridLines: false, state: "frozen", ySplit: 5 }],
      pageSetup: {
        orientation: "landscape",
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        printTitlesRow: "1:5",
      },
    });
    ws.getColumn(1).width = 2;
    ws.getCell("B2").value = "HumanErrorLab";
    ws.getCell("B2").font = {
      size: 14,
      bold: true,
      color: { argb: "FF19366A" },
    };
    ws.getCell("B3").value = title;
    head.forEach((label, i) => {
      const col = ws.getColumn(i + 2);
      col.width = Math.min(
        60,
        Math.max(
          i ? 18 : 24,
          label.length + 4,
          ...records.map((a) => String(a[i]).length + 3),
        ),
      );
      ws.getCell(2, i + 2).border = {
        bottom: { style: "thin", color: { argb: "FFB3C9F4" } },
      };
    });
    [head, ...records].forEach((r, i) => {
      const row = ws.getRow(i + 5);
      row.values = [null, ...r];
      row.height =
        14 *
        Math.max(
          1,
          ...r.map((v, k) =>
            Math.ceil(
              String(v).length / ((ws.getColumn(k + 2).width || 25) - 4),
            ),
          ),
        );
      row.eachCell((c) => {
        c.font = {
          size: 10,
          bold: !i,
          color: { argb: i ? "FF182744" : "FFFFFFFF" },
        };
        c.alignment = {
          vertical: "middle",
          wrapText: true,
          horizontal: i ? undefined : "center",
        };
        if (!i)
          c.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FF21457A" },
          };
      });
    });
    if (records.length)
      ws.autoFilter = {
        from: { row: 5, column: 2 },
        to: { row: records.length + 5, column: head.length + 1 },
      };
    return ws;
  }
  const count = (v: string, n: number) => ({
    formula:
      "COUNTIF('All executions'!D6:D" + (rows.length + 5) + ',"' + v + '")',
    result: n,
  });
  const summary = sheet(
    "Summary",
    ["Metric", "Value"],
    [
      ["Passed", count("passed", s.passed)],
      ["Failed", count("failed", s.failed)],
      [
        "Reliability",
        {
          formula: 'IFERROR(C6/SUM(C6:C7),"n.a.")',
          result: s.score === null ? "n.a." : s.score / 100,
        },
      ],
      ["Inconclusive", count("inconclusive", s.inconclusive)],
      ["Skipped", count("skipped", s.skipped)],
      ["Unsupported", count("unsupported", s.unsupported)],
    ],
  );
  summary.getCell("C8").numFmt = "0.0%";
  sheet("All executions", header, rows.map(values));
  for (const status of ["passed", "failed"])
    sheet(
      status === "passed" ? "Passed tests" : "Failed tests",
      header,
      rows.filter((r) => r.status === status).map(values),
    );
  const found = rows.flatMap((r) => r.defectOccurrences);
  sheet(
    "Defects",
    ["Signature", "Run", "Severity", "Classification", "Status"],
    found.map((o) => [
      o.defect.signature,
      o.runId,
      o.defect.severity,
      o.defect.classification,
      o.defect.status,
    ]),
  );
  sheet(
    "Reproduction steps",
    [
      "Run",
      "Original sequence",
      "Reduced sequence",
      "Successes",
      "Attempts",
      "Reduction (%)",
    ],
    found.map((o) => [
      o.runId,
      desc(o.sequence),
      o.minimum ? desc(o.minimum.sequence) : "Pending",
      o.minimum?.successes,
      o.minimum?.attempts,
      o.minimum?.reduction,
    ]),
  );
  sheet(
    "Analytics",
    ["Run", "Scenario", "Expected", "Observed", "Duration (ms)", "Outcome"],
    rows.flatMap((r) =>
      r.simulationSteps.map((t) => [
        r.id,
        catalog[t.scenarioId - 1].name,
        t.result?.expected,
        t.result?.actual,
        t.duration,
        t.status,
      ]),
    ),
  );
  return book.xlsx.writeBuffer();
}
async function pdf(rows: Rows, id: number) {
  const s = stats(rows),
    findings = rows.flatMap((r) => r.defectOccurrences);
  const font = readFileSync(
    "node_modules/@fontsource/noto-sans-bengali/files/noto-sans-bengali-bengali-400-normal.woff2",
  ).toString("base64");
  let html = `<style>@font-face{font-family:bn;src:url(data:font/woff2;base64,${font})}body{font:14px/1.55 Arial,bn;color:#192947;overflow-wrap:anywhere}h1{font-size:36px;line-height:1.1;letter-spacing:-1.5px}h2{font-size:21px}b,small{color:#194eae}small{letter-spacing:1.5px}article{break-before:page}section{break-inside:avoid}aside{padding:18px;background:#eef4ff;border-left:4px solid #296cff;margin:16px 0}img{display:block;max-height:420px;max-width:100%;border:1px solid #dde4ef;margin:12px 0}i{display:block;background:#3071ed;height:12px;margin:6px 0 13px}strong{font-size:25px}p{margin:6px 0}</style><small>HUMANERRORLAB / STUDY ${id}</small><h1>Workflow reliability</h1>
 <p>Local DemoMart · ${new Date().toISOString().slice(0, 10)} · ${rows.length} executions</p>
 <h2>Executive summary</h2><p>${esc([...new Set(rows.map((r) => r.project.name))].join(", "))}</p><aside><strong>${s.score === null ? "No conclusive runs" : s.score + "% reliability"}</strong><p>${s.passed} passed and ${s.failed} failed. Only these outcomes enter the score.</p></aside>
 <h2>Execution outcomes</h2>${Object.entries({
   Passed: s.passed,
   Failed: s.failed,
   Inconclusive: s.inconclusive,
   Skipped: s.skipped,
   Unsupported: s.unsupported,
   Other:
     rows.length -
     s.passed -
     s.failed -
     s.inconclusive -
     s.skipped -
     s.unsupported,
 })
   .map(
     ([k, v]) =>
       k +
       " · " +
       v +
       '<i style="width:' +
       (100 * v) / rows.length +
       "%;background:" +
       (k === "Failed" ? "#e35163" : "#3071ed") +
       '"></i>',
   )
   .join("")}
 <h2>Conclusion and recommendations</h2><p>${new Set(findings.map((o) => o.defect.signature)).size} distinct failure signatures. ${findings.length ? "Replay the reduced sequences in corrected mode. Review duplicate writes, draft persistence and validation rules where applicable." : "Expand the sample before drawing conclusions."}</p>
 <h2>Limitations</h2>Results apply only to these synthetic shoppers and configured requirements. Reduction searches are bounded and do not prove a global minimum. The store intentionally includes defects.`;
  for (const run of rows) {
    html +=
      "<article><small>RUN " +
      run.id +
      " / " +
      run.status.toUpperCase() +
      "</small><h2>" +
      esc(run.project.name) +
      "</h2>" +
      run.createdAt.toISOString() +
      " · " +
      run.browser +
      " · " +
      run.engine +
      " · " +
      run.mode +
      " · " +
      run.duration +
      " ms<aside>Open a fresh DemoMart cart and follow these actions.<br>" +
      esc(desc((run.config as any).ids)) +
      "</aside>";
    for (const o of run.defectOccurrences)
      html +=
        "<p><b>" +
        esc(o.defect.signature) +
        "</b> · " +
        o.defect.severity +
        " · " +
        esc(o.defect.classification) +
        "</p>" +
        (o.minimum
          ? "<p>Reduced to " +
            esc(desc(o.minimum.sequence)) +
            " · " +
            o.minimum.reduction.toFixed(1) +
            "% removed · " +
            o.minimum.successes +
            "/" +
            o.minimum.attempts +
            " verified</p>"
          : "");
    for (const t of run.simulationSteps) {
      const result = t.result,
        shot =
          result?.screenshot &&
          (await db.screenshot.findUnique({
            where: { id: result.screenshot.id },
          }));
      html +=
        "<section><h3>" +
        esc(catalog[t.scenarioId - 1].steps) +
        " · " +
        t.status +
        "</h3><p>Expected <b>" +
        esc(result?.expected) +
        "</b> &nbsp; Observed <b>" +
        esc(result?.actual) +
        "</b></p>" +
        (shot
          ? '<img src="data:image/png;base64,' +
            Buffer.from(shot.image).toString("base64") +
            '"/>'
          : "<p>No screenshot retained.</p>") +
        "</section>";
    }
    html += "</article>";
  }
  const browser = await chromium.launch(chromeOptions());
  try {
    const page = await browser.newPage({ javaScriptEnabled: false });
    await page.setContent(html);
    return await page.pdf({
      format: "A4",
      printBackground: true,
      displayHeaderFooter: true,
      margin: { top: 68, bottom: 65, left: 54, right: 54 },
      headerTemplate:
        '<div style="font:10px Arial;margin-left:54px;color:#245aba">HumanErrorLab &nbsp; / &nbsp; Technical report ' +
        id +
        "</div>",
      footerTemplate:
        '<div style="font:10px Arial;margin-left:54px">Synthetic QA study &nbsp; · &nbsp; <span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    });
  } finally {
    await browser.close();
  }
}
export async function download(req: Request, res: Response) {
  const format = z
    .enum(["csv", "json", "xlsx", "pdf"])
    .parse(req.params.format);
  const filters = filter.parse(req.query);
  const records = await runs(res.locals.uid, filters);
  if (!records.length) reject("No matching executions");
  if (format === "pdf" && records.length > 100)
    reject("Limit PDF exports to 100 runs");
  const report = await db.report.create({
    data: { userId: res.locals.uid, format, count: records.length, filters },
  });
  const file =
    format === "pdf"
      ? await pdf(records, report.id)
      : format === "xlsx"
        ? await excel(records)
        : format === "csv"
          ? csv(records)
          : JSON.stringify(
              { id: report.id, stats: stats(records), records },
              null,
              2,
            );
  res.attachment("HumanErrorLab-" + report.id + "." + format).send(file);
}
