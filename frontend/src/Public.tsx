import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowRight,
  Play,
  MousePointerClick,
  Layers3,
  Users,
  Workflow,
  GitBranch,
  ScanSearch,
  FileChartColumn,
  ChevronDown,
  Menu,
  X,
} from "lucide-react";
import { Brand, Git, github, send, get, Tile } from "./common";
import { catalog, categories, personas, engines } from "../../shared/catalog";
import Flow from "./Flow";
export function Landing() {
  const nav = useNavigate(),
    [busy, set] = useState(false),
    [menu, open] = useState(false);
  async function demo() {
    set(true);
    if ((await get("/me").catch(() => null)) || (await send("/auth/guest")))
      nav("/lab");
    set(false);
  }
  return (
    <div className="landing">
      <header className="site">
        <div className="wrap row spread">
          <Brand />
          <nav className={menu ? "show" : ""} onClick={() => open(false)}>
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#scenarios">Error library</a>
            <Link to="/research">Research</Link>
          </nav>
          <div className="row">
            <Link className="plain login" to="/login">
              Sign in
            </Link>
            <Link className="btn primary" to="/register">
              Get started <ArrowRight />
            </Link>
            <button
              className="mobile"
              aria-label="Open navigation"
              onClick={() => open(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <div className="stage">
        <div className="wrap hero">
          <div className="intro">
            <div className="eyebrow">
              <span /> Human error simulation
            </div>
            <h1>
              Test the mistakes
              <br />
              <em>real people make.</em>
            </h1>
            <p>
              Simulate unpredictable user behavior, uncover hidden workflow
              failures, and capture the steps to reproduce them.
            </p>
            <div className="row actions">
              <button className="primary" disabled={busy} onClick={demo}>
                <Play fill="currentColor" />
                {busy ? "Opening lab…" : "Try live demo"}
              </button>
              <a className="btn" href={github} target="_blank" rel="noreferrer">
                <Git />
                View on GitHub
              </a>
            </div>
          </div>
          <Flow />
        </div>
      </div>
      <div className="wrap strip">
        {[
          [MousePointerClick, catalog.length - 1, "Error scenarios"],
          [Layers3, categories.length - 1, "Error categories"],
          [Workflow, engines.length, "Automation engines"],
          [Users, personas.length, "User personas"],
        ].map(([Icon, n, label]: any) => (
          <div key={label}>
            <i>
              <Icon />
            </i>
            <div>
              <strong>{n}</strong>
              <p>{label}</p>
            </div>
          </div>
        ))}
      </div>
      <main className="wrap">
        <section className="block" id="features">
          <small>Capabilities</small>
          <h2>Find the failure. Keep the evidence.</h2>
          <div className="grid3">
            {[
              [
                GitBranch,
                "Combine mistakes",
                "Chain a slow response, a repeated click and a refresh into one repeatable experiment.",
              ],
              [
                ScanSearch,
                "Reduce a failing sequence",
                "Remove optional actions, then replay the shorter workflow to verify the same failure.",
              ],
              [
                FileChartColumn,
                "Review the evidence",
                "Compare browser screenshots and assertions. Export the results as PDF, Excel, CSV or JSON.",
              ],
            ].map(([I, t, c]: any) => (
              <article key={t}>
                <I />
                <h3>{t}</h3>
                <p>{c}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="block" id="how">
          <small>How it works</small>
          <h2>One store, two ways to test it.</h2>
          <div className="grid3">
            {[
              "Choose a mistake from the library or build a sequence.",
              "Run the workflow on a disposable DemoMart cart with a real browser.",
              "Replay failures in corrected mode and compare the two outcomes.",
            ].map((s, i) => (
              <article key={s}>
                <small>0{i + 1}</small>
                <p>{s}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="block" id="scenarios">
          <small>Error library</small>
          <h2>Explore the scenarios</h2>
          {categories.slice(1).map((c) => (
            <details key={c}>
              <summary>
                {c}
                <ChevronDown />
              </summary>
              {catalog
                .filter((x) => x.category === c)
                .map((x) => (
                  <p key={x.id}>
                    <b>{x.name}</b> · {x.steps}
                  </p>
                ))}
            </details>
          ))}
        </section>
        <section className="block">
          <small>Research</small>
          <h2>Which mistakes matter together?</h2>
          <p>
            The study compares normal checkout, individual mistakes and combined
            sequences. It measures the additional defects that combinations
            reveal in a controlled store.
          </p>
          <Link className="btn" to="/research">
            Read the methodology <ArrowRight />
          </Link>
        </section>
      </main>
      <footer className="wrap row spread">
        <Brand />
        <p>
          Aniruddho Saha · Software Engineering · Daffodil International
          University
        </p>
      </footer>
    </div>
  );
}
export function Auth({ mode }: { mode: string }) {
  const nav = useNavigate(),
    registering = mode === "register",
    forgot = mode === "forgot",
    reset = mode === "reset";
  const schema = z.object({
    name: registering ? z.string().trim().min(1) : z.string().optional(),
    email: reset ? z.string().optional() : z.email(),
    password: forgot
      ? z.string().optional()
      : registering || reset
        ? z
            .string()
            .min(10)
            .regex(
              /(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
              "Use upper and lower case and a digit",
            )
        : z.string().min(1),
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });
  const submit = handleSubmit(async (data) => {
    const r = await send(
      "/auth/" + mode,
      { ...data, token: new URLSearchParams(location.search).get("token") },
      "post",
      forgot
        ? "Check your development inbox for a reset link."
        : reset
          ? "Password updated"
          : "",
    );
    if (r) nav(forgot || reset ? "/login" : "/dashboard", { replace: true });
  });
  const label = registering
    ? "Create account"
    : forgot
      ? "Send reset link"
      : reset
        ? "Set new password"
        : "Sign in";
  return (
    <div className="auth">
      <form onSubmit={submit} className="tile stack">
        <Brand />
        <h1>{label}</h1>
        {registering && (
          <label>
            Name
            <input {...register("name")} autoComplete="name" />
          </label>
        )}
        {!reset && (
          <label>
            Email
            <input {...register("email")} type="email" autoComplete="email" />
          </label>
        )}
        {!forgot && (
          <label>
            Password
            <input
              {...register("password")}
              type="password"
              autoComplete={
                registering || reset ? "new-password" : "current-password"
              }
            />
          </label>
        )}
        {(registering || reset) && (
          <p>
            Use at least 10 characters, including uppercase, lowercase and a
            digit.
          </p>
        )}
        {Object.values(errors).map((e, i) => (
          <p className="danger" key={i}>
            {e.message}
          </p>
        ))}
        <button disabled={isSubmitting} className="primary">
          {label}
          <ArrowRight />
        </button>
        {mode === "login" ? (
          <div className="row spread">
            <Link to="/forgot">Forgot password?</Link>
            <Link to="/register">Register</Link>
          </div>
        ) : (
          <Link to="/login">Back to sign in</Link>
        )}
      </form>
    </div>
  );
}
export function Formulas() {
  return (
    <Tile title="How the metrics work">
      <div className="stack">
        <p>
          <b>Reliability</b> = 100 × passed runs / (passed + failed). No score
          appears without conclusive runs.
        </p>
        <p>
          <b>Reproduction</b> = 100 × signature matches / verification attempts.
          Candidate searches are excluded.
        </p>
        <p>
          <b>Reduction</b> = 100 × (original actions − retained actions) /
          original actions.
        </p>
        <p>
          <b>Combination gain</b> counts distinct signatures found in combined
          runs and absent from individual runs.
        </p>
      </div>
    </Tile>
  );
}
export function Research() {
  return (
    <main className="wrap research stack">
      <div className="row spread">
        <Brand />
        <Link className="btn" to="/dashboard">
          Workspace <ArrowRight />
        </Link>
      </div>
      <small>Research overview</small>
      <h1>
        An Automated Human Error Simulation Framework for Web Applications
      </h1>
      <Tile title="Research question">
        <p>
          Can combinations of ordinary interaction mistakes expose workflow
          defects that single actions miss? The objective is to find repeatable
          functional failures and reduce the sequence needed to trigger them.
        </p>
      </Tile>
      <Tile title="Method and architecture">
        <p>
          React sends a bounded workflow to Express. A worker reads the MySQL
          queue, opens an isolated DemoMart cart with Playwright or Selenium,
          and compares visible behavior with configured requirements. Socket.IO
          streams the events. FastAPI summarizes de-identified outcomes.
        </p>
        <p>
          The experiment compares three arms with equal run counts. A seeded
          generator samples compatible actions. The reducer removes chunks,
          keeps changes that reproduce the same signature, and verifies the
          result twice. It may find a local minimum.
        </p>
      </Tile>
      <Formulas />
      <Tile title="Scope and next steps">
        <p>
          Synthetic personas describe configurable delays and sampling
          preferences. They have no population-level validation. Intentionally
          planted defects cannot predict performance on other applications.
          Future work includes larger trials, more locales and independently
          reviewed defect classifications.
        </p>
      </Tile>
      <Tile title="Aniruddho Saha">
        <p>
          Department of Software Engineering, Daffodil International University
        </p>
        <a href={github} className="btn">
          <Git />
          GitHub repository
        </a>
      </Tile>
    </main>
  );
}
