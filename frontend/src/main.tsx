import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Navigate,
  useLocation,
  Link,
  useNavigate,
} from "react-router-dom";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { io } from "socket.io-client";
import {
  LayoutDashboard,
  FolderKanban,
  FlaskConical,
  Radio,
  Library,
  Bug,
  ChartSpline,
  FileText,
  Settings as Cog,
  BookOpen,
  LogOut,
  PanelLeft,
  Bell,
  Sun,
  Moon,
} from "lucide-react";
import { Brand, client, Toast, get, send, toast } from "./common";
import { Auth, Landing, Research } from "./Public";
import { Dashboard } from "./Dashboard";
import {
  Projects,
  Library as Catalog,
  Defects,
  Settings,
  Reports,
} from "./Manage";
import { Lab, Monitor } from "./Lab";
import "@fontsource-variable/inter";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/noto-sans-bengali";
import "./style.css";
const routes = [
  ["dashboard", "Dashboard", LayoutDashboard, Dashboard],
  ["projects", "Projects", FolderKanban, Projects],
  ["lab", "Simulation lab", FlaskConical, Lab],
  ["monitor", "Live monitor", Radio, Monitor],
  ["library", "Error library", Library, Catalog],
  ["defects", "Defects", Bug, Defects],
  ["analytics", "Analytics", ChartSpline, Dashboard],
  ["reports", "Report center", FileText, Reports],
  ["settings", "Settings", Cog, Settings],
  ["research", "Research", BookOpen, Research],
] as const;
function Shell() {
  const { pathname, search } = useLocation(),
    nav = useNavigate(),
    [collapse, toggle] = useState(false),
    [menu, open] = useState(false),
    [bell, show] = useState(false);
  const {
    data: d,
    isError,
    error,
  } = useQuery({
    queryKey: ["workspace"],
    queryFn: () => get("/workspace"),
    refetchInterval: (q) => (q.state.data?.stats.active ? 3500 : 30000),
  });
  useEffect(() => {
    window.scrollTo(0, 0);
    open(false);
    show(false);
  }, [pathname, search]);
  useEffect(() => {
    if (!d) return;
    const socket = io();
    socket.on("execution", (e) => {
      client.invalidateQueries({ queryKey: ["execution", e.runId] });
      if (e.message.startsWith("Execution ")) {
        client.invalidateQueries({ queryKey: ["workspace"] });
        client.invalidateQueries({ queryKey: ["analytics"] });
        if (d.settings.notify) toast("Run #" + e.runId + " · " + e.message);
      }
    });
    return () => {
      socket.close();
    };
  }, [d?.user.id, d?.settings.notify]);
  if (isError)
    return (error as any).response?.status === 401 ? (
      <Navigate replace to="/login" />
    ) : (
      <div className="auth">
        <button onClick={() => location.reload()}>
          Workspace unavailable · Retry
        </button>
      </div>
    );
  if (!d) return <div className="skeleton" />;
  const [path, title, , Page] =
    routes.find(([p]) => pathname === "/" + p) || routes[0];
  const changeTheme = () =>
    send(
      "/settings",
      {
        ...d.settings,
        name: d.user.name,
        theme: d.settings.theme === "light" ? "dark" : "light",
      },
      "put",
    );
  return (
    <div
      className={
        "shell " +
        d.settings.theme +
        (collapse ? " collapse" : "") +
        (menu ? " menu" : "")
      }
    >
      {menu && <div className="shade" onClick={() => open(false)} />}
      <aside className="side">
        <Brand />
        <nav>
          {routes.map(([k, t, I], i) => (
            <div key={k}>
              {[0, 2, 6, 8].includes(i) && (
                <small>
                  {
                    (
                      {
                        0: "Workspace",
                        2: "Testing",
                        6: "Insights",
                        8: "System",
                      } as any
                    )[i]
                  }
                </small>
              )}
              <NavLink title={t} to={"/" + k}>
                <I />
                <span>{t}</span>
              </NavLink>
            </div>
          ))}
        </nav>
        <button
          className="plain"
          title="Sign out"
          onClick={async () => {
            if (await send("/logout")) {
              client.clear();
              nav("/");
            }
          }}
        >
          <LogOut />
          <span>Sign out</span>
        </button>
      </aside>
      <div className="work">
        <header className="top row spread">
          <div className="row">
            <button
              aria-label="Toggle navigation"
              onClick={() =>
                innerWidth < 900 ? open(!menu) : toggle(!collapse)
              }
            >
              <PanelLeft />
            </button>
            <span>Workspace /</span> <b>{title}</b>
          </div>
          <div className="row">
            <button aria-label="Toggle theme" onClick={changeTheme}>
              {d.settings.theme === "light" ? <Moon /> : <Sun />}
            </button>
            <button
              aria-label="Notifications"
              onClick={() => {
                show(!bell);
                if (!bell) send("/notifications/read");
              }}
            >
              <Bell />
              {d.settings.notify &&
                d.notifications.some((n: any) => !n.seen) && (
                  <i className="dot" />
                )}
            </button>
            <Link to="/settings" className="avatar" title={d.user.name}>
              {d.user.name.charAt(0).toUpperCase()}
            </Link>
          </div>
          {bell && (
            <div className="pop tile">
              <h3>Notifications</h3>
              {d.notifications.length ? (
                d.notifications.map((n: any) => (
                  <p className="entry" key={n.id}>
                    {n.message}
                  </p>
                ))
              ) : (
                <p>No activity yet</p>
              )}
            </div>
          )}
        </header>
        <main className="stack">
          <Page key={path + search} d={d} analytics={path === "analytics"} />
        </main>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <BrowserRouter>
      <Toast />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/research" element={<Research />} />
        {["register", "login", "forgot", "reset"].map((m) => (
          <Route key={m} path={"/" + m} element={<Auth key={m} mode={m} />} />
        ))}
        <Route path="*" element={<Shell />} />
      </Routes>
    </BrowserRouter>
  </QueryClientProvider>,
);
