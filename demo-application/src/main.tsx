import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { ShoppingBag, FlaskConical } from "lucide-react";
import "@fontsource/noto-sans-bengali";
import "./shop.css";
const products = ["Pocket notebook", "Desk lamp", "Travel mug"],
  prices = [180, 1250, 460];
async function api(action: string, data = {}) {
  const r = await fetch("/mart/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!r.ok) throw Error("Check login or refresh your session");
  return r.json();
}
function validate(kind: string, value: string, broken: boolean) {
  const s = value.normalize("NFC").trim().replace(/\s+/g, " ");
  const digits =
    broken && kind === "digits"
      ? s
      : s.replace(/[০-৯]/g, (c) => String(c.charCodeAt(0) - 2534));
  if (!s) return "Required";
  if (s.length > 120) return "Too long";
  if (kind === "phone")
    return /^\+8801\d{9}$/.test(digits.replace(/[ -]/g, ""))
      ? "Valid mobile"
      : "Invalid mobile";
  if (kind === "digits")
    return /^\d+$/.test(digits) ? digits : "Invalid digits";
  if (kind === "date")
    return /^\d{2}\/\d{2}\/\d{4}$/.test(digits) ? "Valid date" : "Invalid date";
  if (kind === "postcode") return /^\d{4}$/.test(s) ? s : "Invalid postcode";
  if (kind === "voucher") return s.toUpperCase();
  if (/(.)\1{3}/u.test(s)) return "Check spelling";
  if (value.includes("\n"))
    return broken && innerWidth < 600
      ? value.split("\n")[0]
      : value.split("\n").join(", ");
  return s;
}
function App() {
  const [s, set] = useState<any>(),
    [note, write] = useState(""),
    [query, search] = useState(""),
    [view, show] = useState(location.hash),
    [field, type] = useState(""),
    [kind, choose] = useState("text"),
    [result, check] = useState(""),
    [feedback, comment] = useState("Great notebook"),
    [msg, tell] = useState(""),
    [slow, delay] = useState(sessionStorage.getItem("slow") === "yes"),
    [offline, disconnect] = useState(false),
    [estimate, quote] = useState(""),
    [loading, load] = useState(false),
    [account, auth] = useState(false),
    [pending, busy] = useState(0);
  const broken = s?.mode === "Defect";
  async function request(action: string, data = {}) {
    busy((n) => n + 1);
    try {
      const v = await api(action, data);
      set(v);
      tell(v.message);
      return v;
    } catch {
      tell("Request interrupted");
    } finally {
      busy((n) => n - 1);
    }
  }
  useEffect(() => {
    api("read")
      .then((v) => {
        set(v);
        write(
          v.mode === "Corrected" ? localStorage.getItem("checkout") || "" : "",
        );
      })
      .catch(() => api("logout").then(() => location.reload()));
    const change = () => show(location.hash);
    window.addEventListener("hashchange", change);
    const sync = (e: StorageEvent) => {
      if (e.key === "cart" && s?.mode === "Corrected") api("read").then(set);
    };
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("hashchange", change);
      window.removeEventListener("storage", sync);
    };
  }, [s?.mode]);
  if (!s) return <p>Preparing a local cart…</p>;
  function reset(action: string) {
    localStorage.clear();
    sessionStorage.clear();
    api(action).then(() => location.replace("/?reset=" + Date.now()));
  }
  async function cart(action: string, item: number) {
    await request(action, { item });
    localStorage.setItem("cart", String(Date.now()));
  }
  async function delivery() {
    quote("Pending");
    await api("estimate", {});
    quote("Estimate ready");
  }
  function draft(text: string) {
    set({ ...s, draft: text });
    if (broken) {
      clearTimeout((window as any).save);
      (window as any).save = setTimeout(() => request("draft", { text }), 2500);
    } else {
      void fetch("/mart/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        keepalive: true,
      }).then(() => tell("Saved"));
    }
  }
  return (
    <>
      <header>
        <strong>
          <ShoppingBag /> DemoMart
        </strong>
        <span>
          <FlaskConical size={16} /> Local sandbox
        </span>
        <select
          id="mode"
          aria-label="Store mode"
          value={s.mode}
          onChange={(e) => reset(e.target.value)}
        >
          <option>Defect</option>
          <option>Corrected</option>
        </select>
        <button onClick={() => reset("reset")}>Reset</button>
        <button onClick={() => auth(!account)}>Account</button>
      </header>
      {account && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.currentTarget));
            try {
              await api("auth", {
                ...data,
                register:
                  (e.nativeEvent as SubmitEvent).submitter?.id === "register",
              });
              localStorage.clear();
              location.reload();
            } catch {
              tell("Use a unique .test address and 8+ characters");
            }
          }}
        >
          <b>Synthetic accounts only</b>
          <input
            name="email"
            placeholder="shopper@example.test"
            type="email"
            required
          />
          <input
            name="password"
            type="password"
            placeholder="8+ characters"
            required
            minLength={8}
          />
          <button>Login</button>
          <button id="register">Register</button>
          <button type="button" onClick={() => reset("logout")}>
            Logout
          </button>
        </form>
      )}
      <aside id="notice" role="status">
        {msg || "Test data only · No real payments"}
      </aside>
      <main id="ready" data-pending={pending}>
        <section>
          <small>01 / CATALOG</small>
          <h2>Desk essentials</h2>
          <input
            placeholder="Search products"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {products.map(
            (p, i) =>
              p.toLowerCase().includes(query.toLowerCase()) && (
                <article key={p}>
                  <div>
                    <b>{p}</b>
                    <p>৳ {prices[i]} BDT</p>
                  </div>
                  <button id={"add" + i} onClick={() => cart("add", i)}>
                    + Add
                  </button>
                </article>
              ),
          )}
          <h3>Order history</h3>
          <b id="orders">
            {s.orders.length} order{s.orders.length === 1 ? "" : "s"}
          </b>
          {s.orders.map((time: number, i: number) => (
            <p key={i}>
              #{i + 1} · {new Date(time).toLocaleTimeString()} · Simulated
            </p>
          ))}
        </section>
        <section>
          <small>02 / CHECKOUT</small>
          <h2 id="title">
            {view === "#review" ? "Review cart" : "Delivery details"}
          </h2>
          <b id="cart">
            {s.cart.length} item{s.cart.length === 1 ? "" : "s"}
          </b>
          {s.cart.map((p: number, i: number) => (
            <article key={i}>
              {products[p]}
              <button aria-label="Remove" onClick={() => cart("remove", i)}>
                ×
              </button>
            </article>
          ))}
          <h3>
            ৳ {s.cart.reduce((a: number, p: number) => a + prices[p], 0)} BDT
          </h3>
          <textarea
            id="note"
            placeholder="Delivery notes"
            value={note}
            onChange={(e) => {
              write(e.target.value);
              if (!broken) localStorage.setItem("checkout", e.target.value);
            }}
          />
          <button
            id="review"
            onClick={() => {
              if (broken) write("");
              location.hash = "review";
            }}
          >
            Review cart
          </button>
          <button
            className="primary"
            id="pay"
            disabled={!s.cart.length}
            onClick={() => request("pay", { slow })}
          >
            Confirm payment
          </button>
          <button id="repeat" onClick={() => request("repeat", { slow })}>
            Repeat checkout
          </button>
          <p>Delivery options</p>
          <button
            id="load"
            onClick={() => {
              load(true);
              setTimeout(() => load(false), 1800);
            }}
          >
            Load rates
          </button>
          <button
            id="select"
            onClick={() => tell(loading ? "Please wait" : "Selected")}
          >
            Select
          </button>
          <button
            id="disabled"
            aria-disabled="true"
            onClick={() => tell("Coupon unavailable")}
          >
            Apply coupon
          </button>
        </section>
        <section>
          <small>03 / SHOPPER</small>
          <h2>My profile</h2>
          {["name", "address"].map((k) => (
            <div key={k}>
              <input
                id={k}
                aria-label={k}
                value={s[k]}
                onChange={(e) => set({ ...s, [k]: e.target.value })}
              />
              <button
                id={"save" + k}
                onClick={() => request(k, { text: s[k], version: s.revision })}
              >
                Save {k}
              </button>
            </div>
          ))}
          <p>Autosaved draft</p>
          <textarea
            id="draft"
            value={s.draft}
            onChange={(e) => draft(e.target.value)}
          />
          <p>Feedback</p>
          <textarea
            id="feedback"
            value={feedback}
            onChange={(e) => comment(e.target.value)}
          />
          <button id="send" onClick={() => request("send", { text: feedback })}>
            Send feedback
          </button>
          <b id="responses">
            {s.feedback.length} response{s.feedback.length === 1 ? "" : "s"}
          </b>
        </section>
        <section>
          <h3>Input validation</h3>
          <select
            id="kind"
            aria-label="Input format"
            value={kind}
            onChange={(e) => choose(e.target.value)}
          >
            {["text", "postcode", "digits", "date", "phone", "voucher"].map(
              (k) => (
                <option key={k}>{k}</option>
              ),
            )}
          </select>
          <textarea
            id="field"
            aria-label="Test value"
            maxLength={250}
            value={field}
            onChange={(e) => type(e.target.value)}
          />
          <button
            id="validate"
            onClick={() => check(validate(kind, field, broken))}
          >
            Validate
          </button>
          <output id="result">{result}</output>
        </section>
        <section>
          <h3>Local transport</h3>
          <button
            id="offline"
            onClick={() => {
              disconnect(!offline);
              tell("");
            }}
          >
            {offline ? "Reconnect" : "Go offline"}
          </button>
          <button
            id="save"
            onClick={() =>
              offline
                ? tell(broken ? "" : "Offline · retry")
                : request("draft", { text: s.draft })
            }
          >
            Save draft
          </button>
          <button
            id="slow"
            onClick={() => {
              delay(true);
              sessionStorage.setItem("slow", "yes");
            }}
          >
            {slow ? "Slow enabled" : "Slow response"}
          </button>
          <button id="estimate" onClick={delivery}>
            Get estimate
          </button>
          <output id="quote">{estimate}</output>
        </section>
        <section>
          <h3>Recovery controls</h3>
          <button
            id="timeout"
            onClick={async () => {
              await request("pay");
              tell("Timed out");
            }}
          >
            Simulate timeout
          </button>
          <button id="retry" onClick={() => request("retry")}>
            Retry payment
          </button>
          <button id="expire" onClick={() => request("expire")}>
            Expire session
          </button>
        </section>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
