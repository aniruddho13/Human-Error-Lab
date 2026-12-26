import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Plus,
  Copy,
  Archive,
  Trash2,
  Pencil,
  Download,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  catalog,
  categories,
  browsers,
  engines,
  modes,
  defaults,
  percent,
} from "../../shared/catalog";
import {
  Choice,
  Heading,
  Tile,
  Empty,
  send,
  seq,
  elapsed,
  status,
  pct,
  api,
  toast,
} from "./common";
export function Projects({ d }: { d: any }) {
  const [form, set] = useState<any>(),
    [q, search] = useState("");
  const fresh = {
    name: "",
    description: "",
    ...defaults,
    browser: d.settings.browser,
    engine: d.settings.engine,
    target: "DemoMart",
  };
  function values(p: any) {
    const { browser, engine, mode, requirements, target } = p.settings;
    return {
      name: p.name,
      description: p.description,
      browser,
      engine,
      mode,
      requirements,
      target,
      archived: p.archived,
    };
  }
  const save = async ({ id, ...data }: any) => {
    if (
      await send(
        "/projects" + (id ? "/" + id : ""),
        data,
        id ? "put" : "post",
        "Project saved",
      )
    )
      set(null);
  };
  return (
    <>
      <Heading
        title="Projects"
        copy="Manage local test configurations and reusable workflows."
      >
        <button className="primary" onClick={() => set(fresh)}>
          <Plus />
          New project
        </button>
      </Heading>
      <input
        className="search"
        value={q}
        onChange={(e) => search(e.target.value)}
        placeholder="Search projects…"
      />
      {form && (
        <div className="modal">
          <form
            className="tile stack"
            onSubmit={(e) => {
              e.preventDefault();
              save(form);
            }}
          >
            <div className="row spread">
              <h2>{form.id ? "Edit" : "Create"} project</h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => set(null)}
              >
                <X />
              </button>
            </div>
            <label>
              Project name
              <input
                required
                maxLength={90}
                value={form.name}
                onChange={(e) => set({ ...form, name: e.target.value })}
              />
            </label>
            <label>
              Description
              <textarea
                maxLength={500}
                value={form.description}
                onChange={(e) => set({ ...form, description: e.target.value })}
              />
            </label>
            <div className="grid2">
              {Object.entries({
                target: ["DemoMart"],
                mode: modes,
                browser: browsers,
                engine: engines,
              }).map(([k, opts]) => (
                <Choice
                  key={k}
                  label={k}
                  value={form[k]}
                  options={opts}
                  onChange={(v) => set({ ...form, [k]: v })}
                />
              ))}
            </div>
            <b>Required input support</b>
            {Object.entries({
              bengali: "Bengali digits",
              mixed: "Mixed Bangla and English",
              date: "Bangla and English dates",
              mobile: "Bangladeshi mobile numbers",
            }).map(([k, label]) => (
              <label key={k} className="check">
                <input
                  type="checkbox"
                  checked={form.requirements[k]}
                  onChange={(e) =>
                    set({
                      ...form,
                      requirements: {
                        ...form.requirements,
                        [k]: e.target.checked,
                      },
                    })
                  }
                />
                {label}
              </label>
            ))}
            <button className="primary">Save project</button>
          </form>
        </div>
      )}
      <div className="grid2">
        {d.projects
          .filter((p: any) => p.name.toLowerCase().includes(q.toLowerCase()))
          .map((p: any) => (
            <Tile
              key={p.id}
              title={p.name}
              extra={status(p.archived ? "archived" : "ready")}
            >
              <p>{p.description}</p>
              <p>
                DemoMart · {p.settings.mode} · {p.settings.browser} ·{" "}
                {p.settings.engine}
              </p>
              <div className="row">
                {!p.archived && (
                  <Link className="btn primary" to={"/lab?project=" + p.id}>
                    Open lab
                  </Link>
                )}
                <button
                  title="Edit"
                  onClick={() => set({ ...values(p), id: p.id })}
                >
                  <Pencil />
                </button>
                <button
                  title="Duplicate"
                  onClick={() =>
                    set({
                      ...values(p),
                      name: p.name + " copy",
                      archived: false,
                    })
                  }
                >
                  <Copy />
                </button>
                <button
                  title={p.archived ? "Restore" : "Archive"}
                  onClick={() =>
                    save({ ...values(p), id: p.id, archived: !p.archived })
                  }
                >
                  {p.archived ? <RotateCcw /> : <Archive />}
                </button>
                <button
                  title="Delete"
                  onClick={() => {
                    if (confirm("Delete " + p.name + " and all its evidence?"))
                      send(
                        "/projects/" + p.id,
                        { confirm: p.name },
                        "delete",
                        "Project deleted",
                      );
                  }}
                >
                  <Trash2 />
                </button>
              </div>
              <details>
                <summary>History and templates</summary>
                {p.workflows.map((w: any) => (
                  <p key={w.id}>
                    {w.name} · {seq(w.options.ids)}
                  </p>
                ))}
                {d.runs
                  .filter((r: any) => r.projectId === p.id)
                  .map((r: any) => (
                    <p key={r.id}>
                      <Link to={"/monitor?id=" + r.id}>
                        #{r.id} · {seq(r.config.ids)} · {r.status}
                      </Link>
                    </p>
                  ))}
              </details>
            </Tile>
          ))}
      </div>
    </>
  );
}
export function Library({ d }: { d: any }) {
  const [q, search] = useState(""),
    [cat, filter] = useState("All");
  const items = catalog
    .slice(1)
    .filter(
      (x) =>
        (cat === "All" || x.category === cat) &&
        (x.name + x.steps + x.category).toLowerCase().includes(q.toLowerCase()),
    );
  return (
    <>
      <Heading
        title="Error library"
        copy="Explore all 30 executable mistakes and their expected behavior."
      />
      <div className="row">
        <label>
          Search
          <input
            placeholder="Find a scenario…"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <Choice
          label="Category"
          value={cat}
          onChange={filter}
          options={["All", ...categories.slice(1)]}
        />
      </div>
      <p>
        Available for{" "}
        {d.capabilities
          .filter((x: any) => x.supported)
          .map((c: any) => c.engine + " / " + c.browser)
          .join(", ") || "no configured browsers"}
        . Configure timing and expected results in the lab.
      </p>
      {!items.length && <Empty>No matching scenarios</Empty>}
      <div className="grid3">
        {items.map((x) => (
          <Tile key={x.id} title={x.name} extra={<code>#{x.id}</code>}>
            <div className="row">
              {status(x.category)}
              {status(x.severity)}
            </div>
            <p>{x.description}</p>
            <p>Checks for {x.classification.toLowerCase()}.</p>
            <Link to={"/lab?scenario=" + x.id}>Use in lab →</Link>
          </Tile>
        ))}
      </div>
    </>
  );
}
function Finding({ v, d }: { v: any; d: any }) {
  const nav = useNavigate(),
    [note, write] = useState("");
  const update = (data: any) =>
    send("/defects/" + v.id, data, "patch", "Defect updated");
  const [index, setIndex] = useState(0);
  const o = v.defectOccurrences[index] || v.defectOccurrences[0],
    m = o?.minimum,
    r = d.runs.find((r: any) => r.id === o?.runId);
  const result = r?.simulationSteps.find(
    (x: any) => x.result?.id === o?.resultId,
  )?.result;
  async function again(verify = false) {
    const rows = await send("/runs", {
      projectId: v.projectId,
      ids: m?.sequence || o.sequence,
      engine: r.engine,
      browser: r.browser,
      mode: verify ? "Corrected" : r.mode,
      verify: verify ? v.id : undefined,
      overrides: r.config.overrides,
      delay: r.config.delay,
      speed: r.config.speed,
    });
    if (rows) nav("/monitor?id=" + rows[0].id);
  }
  return (
    <Tile title={v.signature} extra={status(v.status)}>
      <p>
        {v.classification} · {r?.project.name}
      </p>
      <div className="grid3">
        <Choice
          label="Severity"
          value={v.severity}
          options={["Low", "Medium", "High", "Critical"]}
          onChange={(severity) => update({ severity })}
        />
        <Choice
          label="Status"
          value={v.status}
          options={[
            "Open",
            "Investigating",
            "Resolved",
            ...(v.status === "Verified" ? ["Verified"] : []),
          ]}
          onChange={(status) => update({ status })}
        />
        <Choice
          label="Occurrence"
          value={index}
          options={v.defectOccurrences.map((o: any, i: number) => [
            i,
            "Run #" + o.runId,
          ])}
          onChange={(v) => setIndex(+v)}
        />
      </div>
      {r && (
        <>
          <p>
            <b>Expected</b> {result?.expected} <b> · Observed</b>{" "}
            {result?.actual}
          </p>
          <p>Start with a fresh cart. {seq(o.sequence)}</p>
          {m && (
            <div className="inset">
              <b>
                {o.sequence.length} → {m.sequence.length} actions ·{" "}
                {pct(Math.round(m.reduction * 10) / 10)} reduction
              </b>
              <p>{seq(m.sequence)}</p>
              <p>
                Removed {seq(m.removed) || "nothing"} · Reproduced {m.successes}
                /{m.attempts} ({pct(percent(m.successes, m.attempts))})
              </p>
            </div>
          )}
          <div className="row">
            <button onClick={() => again()}>
              <RotateCcw />
              Re-run
            </button>
            <button onClick={() => again(true)}>
              <ShieldCheck />
              Verify corrected
            </button>
            {result?.screenshot && (
              <a
                href={"/api/screenshots/" + result.screenshot.id}
                target="_blank"
                rel="noreferrer"
              >
                Screenshot
              </a>
            )}
          </div>
        </>
      )}
      {v.defectComments.map((x: any) => (
        <p key={x.id}>{x.body}</p>
      ))}
      <div className="row tight">
        <input
          placeholder="Developer note"
          value={note}
          onChange={(e) => write(e.target.value)}
        />
        <button
          disabled={!note.trim()}
          onClick={async () => {
            if (await update({ note })) write("");
          }}
        >
          Add note
        </button>
      </div>
    </Tile>
  );
}
export function Defects({ d }: { d: any }) {
  const [q, set] = useState("");
  return (
    <>
      <Heading
        title="Defects"
        copy="Review failure signatures, reproduction attempts and fixes."
      />
      <input
        className="search"
        placeholder="Filter by signature or status"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      <div className="grid2">
        {d.defects
          .filter((v: any) =>
            (v.signature + v.status).toLowerCase().includes(q.toLowerCase()),
          )
          .map((v: any) => (
            <Finding key={v.id} d={d} v={v} />
          ))}
      </div>
      {!d.defects.length && (
        <Empty>
          No functional failures recorded.{" "}
          <Link to="/lab">Run a simulation</Link>
        </Empty>
      )}
    </>
  );
}
export function Settings({ d }: { d: any }) {
  const [s, set] = useState({ ...d.settings, name: d.user.name });
  return (
    <>
      <Heading title="Settings" copy={d.user.email} />
      <div className="grid2">
        <Tile title="Account and defaults">
          <label>
            Name
            <input
              value={s.name}
              onChange={(e) => set({ ...s, name: e.target.value })}
            />
          </label>
          {Object.entries({
            theme: ["dark", "light"],
            browser: browsers,
            engine: engines,
            format: ["pdf", "json", "xlsx", "csv"],
          }).map(([k, options]) => (
            <Choice
              key={k}
              label={k === "format" ? "Report format" : k}
              value={s[k]}
              options={options}
              onChange={(v) => set({ ...s, [k]: v })}
            />
          ))}
          <label className="check">
            <input
              type="checkbox"
              checked={s.notify}
              onChange={(e) => set({ ...s, notify: e.target.checked })}
            />
            Completion notifications
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={s.saveEvidence}
              onChange={(e) => set({ ...s, saveEvidence: e.target.checked })}
            />
            Retain screenshots for future runs
          </label>
          <button
            className="primary"
            onClick={() => send("/settings", s, "put", "Preferences saved")}
          >
            Save preferences
          </button>
        </Tile>
        <Tile title="Local environment">
          <p>
            DemoMart is the only authorized target. Set the local port and
            driver paths in .env and restart the services. Browser and engine
            defaults apply to new projects.
          </p>
          {d.capabilities.map((c: any) => (
            <div key={c.browser + c.engine} className="row spread entry">
              {c.engine} / {c.browser}
              {status(c.supported ? "ready" : "unsupported")}
            </div>
          ))}
          <Link to="/projects">
            Configure store mode and input requirements →
          </Link>
        </Tile>
      </div>
    </>
  );
}
export function Reports({ d }: { d: any }) {
  const [filters, set] = useState<any>({}),
    [busy, wait] = useState(""),
    [pair, choose] = useState([d.runs[0]?.id, d.runs[1]?.id]);
  function update(k: string, v: string) {
    const next = { ...filters, [k]: v };
    if (!v) delete next[k];
    set(next);
  }
  async function download(format: string) {
    wait(format);
    try {
      const r = await api.get("/reports/" + format, {
        params: filters,
        responseType: "blob",
        timeout: 120000,
      });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(r.data);
      link.download = "HumanErrorLab-" + Date.now() + "." + format;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    } catch {
      toast(
        "No matching data or report unavailable. Check the selected filters.",
      );
    } finally {
      wait("");
    }
  }
  return (
    <>
      <Heading
        title="Report center"
        copy="Export stored evidence or compare two executions."
      />
      <Tile title="Generate report">
        <div className="grid3">
          {["from", "to"].map((k) => (
            <label key={k}>
              {k} (UTC)
              <input
                type="date"
                value={filters[k] || ""}
                onChange={(e) => update(k, e.target.value)}
              />
            </label>
          ))}
          {Object.entries({
            projectId: d.projects.map((p: any) => [p.id, p.name]),
            browser: browsers,
            severity: ["Low", "Medium", "High", "Critical"],
          }).map(([k, options]) => (
            <Choice
              key={k}
              label={k === "projectId" ? "Project" : k}
              value={filters[k] || ""}
              options={[["", "All"], ...options]}
              onChange={(v) => update(k, v)}
            />
          ))}
          <label>
            Page (100 runs)
            <input
              min="1"
              type="number"
              value={filters.page || 1}
              onChange={(e) => update("page", e.target.value)}
            />
          </label>
        </div>
        <div className="row">
          {["pdf", "xlsx", "csv", "json"].map((f) => (
            <button
              className={d.settings.format === f ? "primary" : ""}
              key={f}
              disabled={!!busy}
              onClick={() => download(f)}
            >
              <Download />
              {busy === f
                ? "Preparing…"
                : f === "xlsx"
                  ? "Excel"
                  : f.toUpperCase()}
            </button>
          ))}
        </div>
      </Tile>
      <Tile title="Compare executions">
        <div className="grid2">
          {pair.map((id, i) => {
            const r = d.runs.find((x: any) => x.id === id);
            return (
              <div className="inset" key={i}>
                <Choice
                  label={"Execution " + (i ? "B" : "A")}
                  value={id || ""}
                  options={[
                    ["", "Select a run"],
                    ...d.runs.map((r: any) => [
                      r.id,
                      "#" + r.id + " " + r.mode + " · " + r.project.name,
                    ]),
                  ]}
                  onChange={(v) =>
                    choose(pair.map((x, j) => (i === j ? +v : x)))
                  }
                />
                {r && (
                  <>
                    {status(r.status)}
                    <p>
                      {r.browser} · {r.engine} · {elapsed(r.duration)}
                    </p>
                    <p>{seq(r.config.ids)}</p>
                    {r.simulationSteps.map((t: any) => (
                      <p key={t.id}>
                        {t.result?.expected} / {t.result?.actual}
                      </p>
                    ))}
                    <Link to={"/monitor?id=" + id}>View evidence</Link>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </Tile>
    </>
  );
}
