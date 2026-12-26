import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Play,
  Activity,
  Bug,
  MousePointerClick,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { catalog, stats } from "../../shared/catalog";
import { Formulas } from "./Public";
import { Tile, Heading, Empty, get, status, elapsed, pct, seq } from "./common";
const colors = [
  "#3386ff",
  "#28cfad",
  "#fc637c",
  "#f1b658",
  "#a883ff",
  "#42d9ff",
];
const chartStyle = {
  background: "var(--card)",
  border: "1px solid var(--line)",
  borderRadius: 10,
  color: "var(--text)",
  fontSize: 12,
};
function Bars({ values }: { values: any[] }) {
  return values.length ? (
    <ResponsiveContainer width="100%" height={218}>
      <BarChart data={values}>
        <CartesianGrid vertical={false} stroke="var(--line)" />
        <XAxis
          dataKey="name"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          stroke="var(--muted)"
        />
        <YAxis
          width={35}
          fontSize={11}
          allowDecimals={false}
          stroke="var(--muted)"
          axisLine={false}
          tickLine={false}
        />
        <Tooltip contentStyle={chartStyle} cursor={{ fill: "var(--line)" }} />
        <Bar
          isAnimationActive={false}
          dataKey="count"
          barSize={32}
          radius={[6, 6, 0, 0]}
          fill={colors[0]}
        />
      </BarChart>
    </ResponsiveContainer>
  ) : (
    <Empty>No results recorded</Empty>
  );
}
function rank(labels: string[]) {
  const counts: Record<string, number> = {};
  for (const k of labels) counts[k] = (counts[k] || 0) + 1;
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, count }));
}
function Breakdown({ values }: { values: any[] }) {
  return values.length ? (
    values.slice(0, 7).map(({ name, count }) => (
      <div className="counts" key={name}>
        <div className="row spread">
          <span>{name}</span>
          <code>{count}</code>
        </div>
        <div style={{ width: (100 * count) / values[0].count + "%" }} />
      </div>
    ))
  ) : (
    <Empty>No matching actions</Empty>
  );
}
export function History({ rows }: { rows: any[] }) {
  const [limit, set] = useState(8);
  return rows.length ? (
    <>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "Run",
                "Workflow",
                "Engine",
                "Browser",
                "Mode",
                "Duration",
                "Outcome",
              ].map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map((r) => (
              <tr key={r.id}>
                <td>
                  <Link to={"/monitor?id=" + r.id}>#{r.id}</Link>
                </td>
                <td>
                  <Link to={"/monitor?id=" + r.id}>{seq(r.config.ids)}</Link>
                  <p>
                    {r.project.name} · {new Date(r.createdAt).toLocaleString()}
                  </p>
                </td>
                <td>{r.engine}</td>
                <td>{r.browser}</td>
                <td>{r.mode}</td>
                <td>{elapsed(r.duration)}</td>
                <td>{status(r.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > limit && (
        <button onClick={() => set(limit + 10)}>Show more</button>
      )}
    </>
  ) : (
    <Empty>
      No runs here yet. <Link to="/lab">Start a simulation →</Link>
    </Empty>
  );
}
export function Dashboard({
  d,
  analytics = false,
}: {
  d: any;
  analytics?: boolean;
}) {
  const { data: a } = useQuery({
    queryKey: ["analytics"],
    queryFn: () => get("/analytics"),
  });
  const rows: any[] = d.runs,
    s = d.stats;
  const done = rows.filter((r) => r.finished),
    failed = rows.filter((r) => r.status === "failed");
  const mistakes = rows
    .flatMap((r) => r.simulationSteps.map((t: any) => t.scenarioId - 1))
    .filter(Boolean);
  const trend = done
    .slice(0, 30)
    .reverse()
    .map((r, i, arr) => {
      const v = stats(arr.slice(0, i + 1));
      return { run: "#" + r.id, Reliability: v.score, Failures: v.failed };
    });
  const groups = rank(
    failed.flatMap((r) =>
      r.defectOccurrences.map((o: any) => o.defect.classification),
    ),
  );
  const repro = rows
    .flatMap((r) => r.defectOccurrences)
    .filter(
      (o) => o.minimum?.successes === o.minimum?.attempts && o.minimum,
    ).length;
  return (
    <>
      <Heading
        title={analytics ? "Analytics" : "Dashboard"}
        copy={
          analytics
            ? "Compare workflow failures and reproduction rates."
            : "Activity across your testing projects."
        }
      >
        <Link to="/lab" className="btn primary">
          <Play fill="currentColor" />
          New simulation
        </Link>
      </Heading>
      {a?.degraded && <p className="warn">{a.message}</p>}
      <div className="metrics">
        {(analytics
          ? [
              [ShieldCheck, "Reproduction", pct(a?.reproduction)],
              [Activity, "Mean reduction", pct(a?.reduction)],
              [Bug, "Combination gain", a?.gain ?? "—"],
              [
                MousePointerClick,
                "Median duration",
                a?.medianMs != null ? elapsed(a.medianMs) : "—",
              ],
            ]
          : [
              [Activity, "Total executions", rows.length],
              [MousePointerClick, "Mistakes simulated", mistakes.length],
              [Bug, "Distinct defects", d.defects.length],
              [ShieldCheck, "Reliability", pct(s.score)],
            ]
        ).map(([Icon, label, value]: any) => (
          <div className="tile metric" key={label}>
            <div className="row spread">
              {label}
              <Icon />
            </div>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="row totals">
        {[
          ["Projects", d.projects.length],
          ["Passed", s.passed],
          ["Failed", s.failed],
          ["Inconclusive", s.inconclusive],
          ["Skipped", s.skipped],
          ["Unsupported", s.unsupported],
          ["Active", s.active],
          ["Reproduced", repro],
          [
            "Mean time",
            done.length
              ? elapsed(done.reduce((a, r) => a + r.duration, 0) / done.length)
              : "—",
          ],
        ].map(([k, v]) => (
          <span key={k}>
            {k} <b>{v}</b>
          </span>
        ))}
      </div>
      <div className="chartgrid">
        <Tile
          title={analytics ? "Cumulative failures" : "Reliability trend"}
          extra={<code>Last 30 runs</code>}
        >
          {done.length ? (
            <ResponsiveContainer width="100%" height={236}>
              <AreaChart data={trend}>
                <defs>
                  <linearGradient id="chart" x1="0" x2="0" y2="1">
                    <stop stopColor="#3182fd" stopOpacity=".42" />
                    <stop offset="1" stopColor="#3182fd" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <XAxis
                  fontSize={11}
                  stroke="var(--muted)"
                  tickLine={false}
                  axisLine={false}
                  dataKey="run"
                />
                <YAxis
                  domain={analytics ? [0, "auto"] : [0, 100]}
                  unit={analytics ? "" : "%"}
                  width={45}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  stroke="var(--muted)"
                />
                <CartesianGrid
                  stroke="var(--line)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <Tooltip contentStyle={chartStyle} />
                <Area
                  isAnimationActive={false}
                  dataKey={analytics ? "Failures" : "Reliability"}
                  fill="url(#chart)"
                  stroke={colors[0]}
                  strokeWidth={2.5}
                  dot={{ r: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <Empty>Finish a run to see trends.</Empty>
          )}
        </Tile>
        <Tile title="Failure distribution">
          {groups.length ? (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie
                    isAnimationActive={false}
                    data={groups}
                    dataKey="count"
                    innerRadius={52}
                    outerRadius={72}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {groups.map((v, i) => (
                      <Cell fill={colors[i % 6]} key={v.name} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={chartStyle} />
                </PieChart>
              </ResponsiveContainer>
              {groups.map((v, i) => (
                <div key={v.name} className="row spread">
                  <span>
                    <i className="dot" style={{ background: colors[i % 6] }} />
                    {v.name}
                  </span>
                  {v.count}
                </div>
              ))}
            </>
          ) : (
            <Empty>No detected failures</Empty>
          )}
        </Tile>
      </div>
      <div className="grid2">
        <Tile title="Most common mistakes">
          <Breakdown values={rank(mistakes.map((id) => catalog[id].name))} />
        </Tile>
        <Tile title="Browser failures">
          <Bars
            values={(a?.browser || []).map((v: any) => ({
              name: v.browser,
              count: v.failures,
            }))}
          />
        </Tile>
      </div>
      {analytics ? (
        <>
          <div className="grid2">
            <Tile title="Engine failures">
              <Bars
                values={(a?.engine || []).map((v: any) => ({
                  name: v.engine,
                  count: v.failures,
                }))}
              />
            </Tile>
            <Tile title="Mean duration by engine (ms)">
              <Bars
                values={(a?.engine || []).map((v: any) => ({
                  name: v.engine,
                  count: v.meanMs,
                }))}
              />
            </Tile>
            <Tile title="Failure-prone workflows">
              <Breakdown values={rank(failed.map((r) => seq(r.config.ids)))} />
            </Tile>
            <Tile title="Combined failures">
              <Breakdown
                values={rank(
                  failed
                    .filter((r) => r.config.ids.length > 1)
                    .map((r) => seq(r.config.ids)),
                )}
              />
              <p>
                Additional signatures · {a?.additional?.join(", ") || "None"}
              </p>
            </Tile>
          </div>
          <Tile title="Experimental failure clusters">
            {a?.clusters?.available ? (
              <Breakdown
                values={rank(
                  a.clusters.groups.map(
                    (g: any) => "Cluster " + g.label + " · " + g.signature,
                  ),
                )}
              />
            ) : (
              <p>{a?.clusters?.reason || "Clustering unavailable"}</p>
            )}
          </Tile>
          <Formulas />
        </>
      ) : (
        <>
          <Tile
            title="Recent activity"
            extra={<Link to="/monitor">Monitor →</Link>}
          >
            <History rows={rows} />
          </Tile>
          <Tile title="Recent failures">
            <History rows={failed.slice(0, 5)} />
          </Tile>
        </>
      )}
    </>
  );
}
