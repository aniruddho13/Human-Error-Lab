import { useEffect, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUp,
  ArrowDown,
  Play,
  X,
  Pause,
  Square,
  Save,
  Check,
  Plus,
  Terminal,
  MonitorPlay,
  Globe,
  MousePointerClick,
  Keyboard,
  WifiOff,
  Users,
  MoveRight,
} from "lucide-react";
import {
  catalog,
  personas,
  categories,
  browsers,
  engines,
  modes,
} from "../../shared/catalog";
import { generate, strategies } from "../../shared/algorithms";
import {
  Choice,
  Heading,
  Empty,
  Tile,
  send,
  seq,
  status,
  active,
  get,
  elapsed,
  toast,
} from "./common";
const icons = [Globe, MousePointerClick, MoveRight, Keyboard, WifiOff, Users];
function StepList({
  ids,
  update,
  select,
}: {
  ids: number[];
  update: (ids: number[]) => void;
  select: (n: number) => void;
}) {
  const move = (i: number, k: number) => {
    const a = ids.slice();
    [a[i], a[k]] = [a[k], a[i]];
    update(a);
  };
  return (
    <div className="steps">
      {ids.map((id, i) => (
        <div className="step row" key={id}>
          <code>{String(i + 1).padStart(2, "0")}</code>
          <button className="text" onClick={() => select(id)}>
            {catalog[id].name}
          </button>
          <button
            aria-label="Move up"
            disabled={!i}
            onClick={() => move(i, i - 1)}
          >
            <ArrowUp />
          </button>
          <button
            aria-label="Move down"
            disabled={i === ids.length - 1}
            onClick={() => move(i, i + 1)}
          >
            <ArrowDown />
          </button>
          <button
            aria-label="Remove"
            onClick={() => update(ids.filter((n) => n !== id))}
          >
            <X />
          </button>
        </div>
      ))}
    </div>
  );
}
export function Lab({ d }: { d: any }) {
  const [query] = useSearchParams(),
    nav = useNavigate();
  const projects = d.projects.filter((p: any) => !p.archived);
  const initial =
    projects.find((p: any) => p.id === Number(query.get("project"))) ||
    projects[0];
  const [form, setForm] = useState<any>({
    projectId: initial?.id,
    ids: [Number(query.get("scenario")) || 1],
    strategy: "Custom",
    browser: initial?.settings.browser,
    engine: initial?.settings.engine,
    mode: initial?.settings.mode,
    seed: 42,
    speed: "1",
    delay: 40,
    budget: 1,
    repeats: 1,
    overrides: {},
    preferences: [1, 2, 4],
    persona: "Fast user",
    probability: 0.8,
  });
  const [cat, category] = useState("Clicking"),
    [q, search] = useState(""),
    [id, select] = useState(form.ids[0]),
    [busy, setBusy] = useState(false),
    [title, setTitle] = useState(""),
    [last, run] = useState<number>();
  const p = projects.find((p: any) => p.id === form.projectId),
    scenario = catalog[id];
  if (!p)
    return (
      <Empty>
        <Link to="/projects" className="btn">
          Create or restore a project
        </Link>
      </Empty>
    );
  const set = (k: string, v: any) => setForm({ ...form, [k]: v });
  const choice = (key: string, label: string, opts: readonly any[]) => (
    <Choice
      label={label}
      options={opts}
      value={form[key]}
      onChange={(v) => set(key, v)}
    />
  );
  const number = (key: string, label: string, max: number, min = 0) => (
    <label>
      {label}
      <input
        type="number"
        min={min}
        max={max}
        value={form[key]}
        onChange={(e) => set(key, Number(e.target.value))}
      />
    </label>
  );
  const plans = generate(form);
  const profile = {
    preferences: form.preferences,
    probability: form.probability,
    delay: form.delay,
    budget: form.budget,
  };
  const start = async () => {
    setBusy(true);
    const rows = await send("/runs", form);
    setBusy(false);
    if (rows) {
      run(rows[0].id);
      toast(rows.length + " execution(s) queued");
      document
        .getElementById("monitor")
        ?.scrollIntoView({ behavior: "smooth" });
    }
  };
  const supported = d.capabilities.find(
    (c: any) => c.browser === form.browser && c.engine === form.engine,
  )?.supported;
  return (
    <>
      <Heading
        title="Simulation lab"
        copy="Build a workflow and observe its effects on a disposable cart."
      >
        <button
          className="primary"
          onClick={start}
          disabled={busy || !plans.length}
        >
          <Play fill="currentColor" />
          Run simulation
        </button>
      </Heading>
      <div className="setup tile">
        <Choice
          label="Project"
          options={projects.map((v: any) => [v.id, v.name])}
          value={p.id}
          onChange={(v) => {
            const t = projects.find((a: any) => a.id === +v).settings;
            setForm({
              ...form,
              projectId: +v,
              mode: t.mode,
              engine: t.engine,
              browser: t.browser,
            });
          }}
        />
        {choice("mode", "DemoMart mode", modes)}
        {choice("engine", "Automation engine", engines)}
        {choice("browser", "Browser", browsers)}
      </div>
      {!supported && (
        <p className="warn">
          This browser or its driver is missing. The execution will be recorded
          as unsupported.
        </p>
      )}
      <div className="lab">
        <Tile title="Mistake library" extra={<code>30</code>}>
          <input
            placeholder="Search mistakes…"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          {categories.slice(1).map((c, i) => {
            const Icon = icons[i + 1];
            const items = catalog.filter(
              (x) =>
                x.category === c &&
                x.name.toLowerCase().includes(q.toLowerCase()),
            );
            return items.length ? (
              <div key={c}>
                <button
                  className="category"
                  onClick={() => category(cat === c ? "" : c)}
                >
                  <Icon />
                  {c}
                  <code>{items.length}</code>
                </button>
                {(q || cat === c) &&
                  items.map((x) => (
                    <button
                      key={x.id}
                      className={
                        "pick " + (form.ids.includes(x.id) ? "chosen" : "")
                      }
                      onClick={() => {
                        select(x.id);
                        set(
                          "ids",
                          form.ids.includes(x.id)
                            ? form.ids.filter((a: number) => a !== x.id)
                            : [...form.ids, x.id],
                        );
                      }}
                    >
                      {x.name}
                      {form.ids.includes(x.id) ? <Check /> : <Plus />}
                    </button>
                  ))}
              </div>
            ) : null;
          })}
        </Tile>
        <div className="stack">
          <Tile
            title="Workflow builder"
            extra={<code>{form.ids.length} selected</code>}
          >
            <div className="grid2">
              {choice("strategy", "Combination", strategies)}
              <Choice
                label="Synthetic persona"
                value={form.persona}
                options={personas.map((x) => x[0])}
                onChange={(v) => {
                  const [persona, delay, probability, preferences] =
                    personas.find((x) => x[0] === v)!;
                  setForm({
                    ...form,
                    persona,
                    delay,
                    probability,
                    preferences,
                    budget: 3,
                    ...d.profiles.find((x: any) => x.name === v)?.options,
                  });
                }}
              />
            </div>
            {form.strategy === "Baseline" ? (
              <p>Normal checkout with one confirmed payment</p>
            ) : (
              <StepList
                ids={form.ids}
                update={(ids) => set("ids", ids)}
                select={select}
              />
            )}
            {!plans.length && (
              <p className="warn">
                Choose enough compatible steps. Keep session expiry last and use
                one payment workflow.
              </p>
            )}
            {form.strategy !== "Custom" && (
              <div className="plans">
                {plans.map((ids, i) => (
                  <p key={i}>{seq(ids)}</p>
                ))}
              </div>
            )}
            <div className="grid3">
              {choice("speed", "Speed ×", ["0.5", "1", "2"])}
              {number("delay", "Delay (ms)", 2000)}
              {number("repeats", "Repetitions", 3, 1)}
              {number("budget", "Run budget", 10, 1)}
              {number("seed", "Seed", 2147483647)}
              <label>
                Bias (%)
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={Math.round(form.probability * 100)}
                  onChange={(e) => set("probability", +e.target.value / 100)}
                />
              </label>
            </div>
            <details>
              <summary>Persona preferences</summary>
              <p>
                Seeded plans favor these actions with the selected probability.
                These profiles are synthetic.
              </p>
              {catalog.slice(1).map((x) => (
                <label className="check" key={x.id}>
                  <input
                    type="checkbox"
                    checked={form.preferences.includes(x.id)}
                    onChange={(e) =>
                      set(
                        "preferences",
                        e.target.checked
                          ? [...form.preferences, x.id]
                          : form.preferences.filter((i: number) => i !== x.id),
                      )
                    }
                  />
                  {x.name}
                </label>
              ))}
              <button
                onClick={() =>
                  send(
                    "/profiles",
                    { name: form.persona, options: profile },
                    "put",
                    "Persona saved",
                  )
                }
              >
                Save profile
              </button>
            </details>
            <p className="hint">
              Up to 8 actions per sequence and 10 runs per batch, including
              repetitions.
            </p>
            <button
              className="primary full"
              disabled={busy || !plans.length}
              onClick={start}
            >
              <Play />
              Run {plans.length * form.repeats} simulation
              {plans.length * form.repeats === 1 ? "" : "s"}
            </button>
          </Tile>
          <Tile title="Saved templates">
            <div className="row tight">
              <input
                placeholder="Template name"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <button
                disabled={!title.trim()}
                onClick={async () => {
                  if (
                    await send(
                      "/workflows",
                      { name: title, options: form },
                      "post",
                      "Template saved",
                    )
                  )
                    setTitle("");
                }}
              >
                <Save />
                Save
              </button>
            </div>
            {p.workflows.map((w: any) => (
              <div className="row spread" key={w.id}>
                <button
                  className="plain"
                  onClick={() => {
                    setForm(w.options);
                    select(w.options.ids[0] || 0);
                  }}
                >
                  {w.name}
                </button>
                <button
                  aria-label="Delete template"
                  onClick={() => send("/workflows/" + w.id, {}, "delete")}
                >
                  <X />
                </button>
              </div>
            ))}
          </Tile>
        </div>
        <div className="stack">
          <Tile title="Application preview" extra={<MonitorPlay />}>
            <img
              src="/demomart.png"
              alt="DemoMart checkout preview"
              className="preview"
            />
            <div className="row spread">
              <b>DemoMart</b>
              {status(
                last
                  ? d.runs.find((r: any) => r.id === last)?.status || "queued"
                  : "ready",
              )}
            </div>
            <p>Local sandbox · {form.mode} mode</p>
          </Tile>
          <Tile title={scenario.name} extra={<code>#{id}</code>}>
            <p>{scenario.steps}.</p>
            <label>
              Expected result
              <input
                key={id}
                value={form.overrides[id] ?? scenario.expected}
                onChange={(e) =>
                  set("overrides", { ...form.overrides, [id]: e.target.value })
                }
              />
            </label>
            <p className="hint">
              {scenario.classification} · {scenario.severity}
            </p>
            {scenario.requirement &&
              !p.settings.requirements[scenario.requirement] && (
                <p className="warn">
                  Requirement disabled. This assertion is skipped.
                </p>
              )}
          </Tile>
          <button onClick={() => nav("/monitor")}>
            Execution history <MoveRight />
          </button>
        </div>
      </div>
      <div id="monitor">
        {last ? (
          <Monitor d={d} embedded={last} />
        ) : (
          <Tile title="Execution log" extra={<Terminal />}>
            <code>Ready for a local run.</code>
          </Tile>
        )}
      </div>
    </>
  );
}
export function Monitor({ d, embedded }: { d: any; embedded?: number }) {
  const [params] = useSearchParams(),
    nav = useNavigate();
  const id = embedded || Number(params.get("id")) || d.runs[0]?.id;
  const { data: r, isError } = useQuery({
    queryKey: ["execution", id],
    queryFn: () => get("/runs/" + id),
    enabled: !!id,
    refetchInterval: (q) => (active(q.state.data) ? 1800 : false),
  });
  const [, tick] = useState(0);
  useEffect(() => {
    if (active(r)) {
      const i = setInterval(() => tick((v) => v + 1), 1000);
      return () => clearInterval(i);
    }
  }, [r]);
  if (!id || isError)
    return (
      <Empty>
        No execution selected. <Link to="/lab">Open the lab</Link>
      </Empty>
    );
  if (!r) return <div className="skeleton" />;
  const steps = r.simulationSteps,
    shot = steps.at(-1)?.result?.screenshot;
  const control = (control: string) =>
    send("/runs/" + id + "/control", { control });
  return (
    <div className="stack">
      {!embedded && (
        <Heading
          title="Execution monitor"
          copy="Live events and stored browser evidence"
        >
          <Choice
            label="Execution"
            options={d.runs.map((x: any) => [
              x.id,
              "#" + x.id + " · " + x.project.name + " · " + x.status,
            ])}
            value={id}
            onChange={(v) => nav("/monitor?id=" + v)}
          />
        </Heading>
      )}
      <Tile title={"Execution #" + id} extra={status(r.status)}>
        <div className="row spread">
          <p>
            {r.browser} · {r.engine} · {r.mode} ·{" "}
            {elapsed(
              active(r) && r.started
                ? Math.max(0, Date.now() - Date.parse(r.started))
                : r.duration,
            )}
          </p>
          {active(r) && (
            <div className="row">
              <button
                onClick={() => control(r.control === "pause" ? "run" : "pause")}
              >
                {r.control === "pause" ? (
                  <>
                    <Play />
                    Resume
                  </>
                ) : (
                  <>
                    <Pause />
                    Pause
                  </>
                )}
              </button>
              <button onClick={() => control("stop")}>
                <Square />
                Stop
              </button>
            </div>
          )}
        </div>
        <p>{seq(r.config.ids)}</p>
        <progress max={r.config.ids.length} value={steps.length} />
        <p>
          {steps.length} of {r.config.ids.length} actions ·{" "}
          {r.executionLogs.at(-1)?.message || "Waiting for worker"}
        </p>
        <div className="grid2">
          <div className="logs">
            {r.executionLogs.map((l: any) => (
              <code className={l.level === "error" ? "danger" : ""} key={l.id}>
                {new Date(l.createdAt).toLocaleTimeString()} &nbsp; {l.message}
              </code>
            ))}
          </div>
          {shot ? (
            <a
              target="_blank"
              rel="noreferrer"
              href={"/api/screenshots/" + shot.id}
            >
              <img
                className="preview"
                alt="Latest browser evidence"
                src={"/api/screenshots/" + shot.id}
              />
            </a>
          ) : (
            <Empty>Browser evidence appears after a recorded action.</Empty>
          )}
        </div>
        {steps.map((s: any) => (
          <div key={s.id} className="entry">
            <b>{catalog[s.scenarioId - 1].name}</b> {status(s.status)}
            <p>
              Expected {s.result?.expected} · Observed {s.result?.actual} ·{" "}
              {elapsed(s.duration)}
            </p>
            {s.result?.screenshot && (
              <a
                href={"/api/screenshots/" + s.result.screenshot.id}
                target="_blank"
                rel="noreferrer"
              >
                View screenshot
              </a>
            )}
          </div>
        ))}
      </Tile>
    </div>
  );
}
