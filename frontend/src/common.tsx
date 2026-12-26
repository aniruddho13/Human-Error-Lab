import axios from "axios";
import { Link } from "react-router-dom";
import { QueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { catalog, finished } from "../../shared/catalog";
export const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});
export const api = axios.create({ baseURL: "/api" });
export const get = async (path: string) => (await api.get(path)).data;
export function toast(message: string) {
  window.dispatchEvent(new CustomEvent("notice", { detail: message }));
}
export function Toast() {
  const [msg, set] = useState("");
  useEffect(() => {
    let timer: number;
    function show(e: any) {
      set(e.detail);
      clearTimeout(timer);
      timer = window.setTimeout(() => set(""), 3800);
    }
    window.addEventListener("notice", show);
    return () => {
      window.removeEventListener("notice", show);
      clearTimeout(timer);
    };
  }, []);
  return msg ? (
    <div className="toast" role="status">
      {msg}
    </div>
  ) : null;
}
export async function send(
  path: string,
  data: any = {},
  method = "post",
  message = "",
) {
  try {
    const r = await api.request({
      method,
      url: path,
      data,
      headers: { "Content-Type": "application/json" },
    });
    await client.invalidateQueries();
    if (message) toast(message);
    return r.data;
  } catch (e: any) {
    toast(
      e.response?.data?.error || "Request failed. Check the local service.",
    );
    return null;
  }
}
export function Brand() {
  return (
    <Link to="/" className="brand">
      <img alt="" src="/logo.svg" />
      <span>
        HumanError<span>Lab</span>
      </span>
    </Link>
  );
}
export const status = (s: string) => <span className={"badge " + s}>{s}</span>;
export const seq = (ids: number[]) =>
  ids.map((i) => catalog[i].name).join(" → ");
export const pct = (n?: number | null) => (n == null ? "—" : n + "%");
export const elapsed = (n: number) => (n / 1000).toFixed(1) + "s";
export const active = (r: any) => r && !finished.includes(r.status);
export function Choice({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly any[];
  value: any;
  onChange: (v: any) => void;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) =>
          Array.isArray(o) ? (
            <option key={o[0]} value={o[0]}>
              {o[1]}
            </option>
          ) : (
            <option key={o}>{o}</option>
          ),
        )}
      </select>
    </label>
  );
}
export function Tile({
  title,
  children,
  extra,
}: {
  title: string;
  children: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <section className="tile">
      <div className="row spread">
        <h3>{title}</h3>
        {extra}
      </div>
      {children}
    </section>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
export function Heading({
  title,
  copy,
  children,
}: {
  title: string;
  copy: string;
  children?: ReactNode;
}) {
  return (
    <div className="heading">
      <div>
        <h1>{title}</h1>
        <p>{copy}</p>
      </div>
      {children}
    </div>
  );
}
export const github = "https://github.com/aniruddho13/Human-Error-Lab";
export function Git() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0a12 12 0 0 0-3.79 23.38c.6.11.82-.26.82-.58v-2.24c-3.34.73-4.04-1.42-4.04-1.42-.55-1.38-1.33-1.75-1.33-1.75-1.09-.75.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5 1 .1-.77.42-1.3.76-1.6-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.31-.54-1.56.12-3.18 0 0 1.01-.32 3.3 1.23a11.6 11.6 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.62.25 2.87.12 3.18a4.6 4.6 0 0 1 1.23 3.22c0 4.61-2.8 5.62-5.48 5.92.43.37.81 1.1.81 2.23v3.3c0 .32.22.69.83.58A12 12 0 0 0 12 0" />
    </svg>
  );
}
