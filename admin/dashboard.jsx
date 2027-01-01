import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  Download,
  Sun,
  Moon,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
const day = 86400000,
  date = (n) => new Date(n).toISOString().slice(0, 10);
const fmt = (n) => n.toLocaleString("en-US");
function group(rows, metric, field = "total") {
  return rows.reduce((sum, r) => sum + (r.metric === metric ? r[field] : 0), 0);
}
function Table({ title, head, rows }) {
  return (
    <section>
      <h2>{title}</h2>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((v, i) => (
                    <td key={i}>{typeof v === "number" ? fmt(v) : v}</td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={head.length}>No records in range</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
function exportRows({ from, to, rows, cloudflare }) {
  const csv = [
    [
      "UTC day or range",
      "Source",
      "Metric",
      "Segment",
      "Count",
      "Total milliseconds",
    ],
    ...rows.map((r) => [
      r.day,
      [
        "public_request",
        "request",
        "api",
        "online_start",
        "online_finish",
      ].includes(r.metric)
        ? "Operations"
        : "Opt-in",
      r.metric,
      r.segment,
      r.total,
      r.ms,
    ]),
  ];
  if (cloudflare.status === "Connected")
    for (const key of ["requests", "errors"])
      csv.push([
        from + " to " + to,
        "Cloudflare",
        key,
        "Worker",
        cloudflare[key],
        "",
      ]);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        csv
          .map((r) =>
            r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(","),
          )
          .join("\r\n"),
      ],
      { type: "text/csv" },
    ),
  );
  a.download = "playverse-" + from + "-" + to + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const measures = {
  public_request: "Public page requests",
  api: "API requests",
  online_start: "Online starts",
  online_finish: "Online finishes",
  page: "Opt-in views",
  start: "Starts",
  finish: "Finishes",
  session: "Sessions",
};
function Report({ data }) {
  const { rows, from, to, elapsed, cloudflare } = data;
  const [metric, select] = useState(
      data.publicConnected ? "public_request" : "api",
    ),
    [point, hover] = useState(null);
  const count = (m) => group(rows, m),
    api = count("api"),
    sessions = count("session");
  const breakdown = (m) =>
    [...new Set(rows.filter((r) => r.metric === m).map((r) => r.segment))]
      .map((k) => [
        k,
        group(
          rows.filter((r) => r.segment === k),
          m,
        ),
      ])
      .sort((a, b) => b[1] - a[1]);
  const days = Array.from(
    { length: 1 + (Date.parse(to) - Date.parse(from)) / day },
    (_, i) => date(Date.parse(from) + i * day),
  );
  const values = new Map();
  for (const r of rows)
    if (r.metric === metric)
      values.set(r.day, (values.get(r.day) || 0) + r.total);
  const peak = Math.max(1, ...values.values()),
    active = days[point] || to;
  function modes(prefix) {
    const stats = new Map();
    for (const r of rows)
      if ([prefix + "start", prefix + "finish"].includes(r.metric)) {
        const pair = stats.get(r.segment) || [r.segment, 0, 0];
        pair[r.metric.endsWith("start") ? 1 : 2] += r.total;
        stats.set(r.segment, pair);
      }
    return [...stats.values()].sort((a, b) => b[1] - a[1]);
  }
  const endpoints = breakdown("api").map(([key, n]) => [
    key,
    n,
    Math.round(
      group(
        rows.filter((r) => r.segment === key),
        "api",
        "ms",
      ) / n,
    ) + " ms",
  ]);
  const rate = (band) =>
    api
      ? (
          (100 *
            group(
              rows.filter((r) => r.segment.endsWith(band)),
              "api",
            )) /
          api
        ).toFixed(2) + "%"
      : "—";
  const visits = breakdown("visit"),
    returns = visits.reduce((n, [k, c]) => (k === "new" ? n : n + c), 0);
  return (
    <>
      <div className="summary">
        <span>
          <Activity size={17} /> D1 responded · report {elapsed} ms
        </span>
        <span>Game host · {fmt(count("request"))} page requests</span>
        <span>
          Mean API{" "}
          {api ? Math.round(group(rows, "api", "ms") / api) + " ms" : "—"}
        </span>
        <span>
          4xx {rate("4xx")} · 5xx {rate("5xx")}
        </span>
        <span>
          Cloudflare ·{" "}
          {cloudflare.status === "Connected"
            ? fmt(cloudflare.requests) +
              " invocations · " +
              cloudflare.errors +
              " errors"
            : cloudflare.status}
        </span>
      </div>
      {["Server operations", "Opt-in activity"].map((label, i) => (
        <div key={label}>
          <h2>{label}</h2>
          <div className="cards">
            {Object.entries(measures)
              .slice(i * 4, i * 4 + 4)
              .map(([key, title]) => (
                <button
                  key={key}
                  disabled={key === "public_request" && !data.publicConnected}
                  aria-pressed={metric === key}
                  onClick={() => {
                    select(key);
                    hover(null);
                  }}
                >
                  {title}
                  <b>
                    {key === "public_request" && !data.publicConnected
                      ? "Unavailable"
                      : fmt(count(key))}
                  </b>
                </button>
              ))}
          </div>
        </div>
      ))}
      <section className="chart">
        <div className="flex">
          <h2>{measures[metric]} by day</h2>
          <output>
            {active} · {fmt(values.get(active) || 0)}
          </output>
        </div>
        <div className="bars">
          {days.map((d, i) => (
            <div
              key={d}
              onPointerEnter={() => hover(i)}
              onClick={() => hover(i)}
              title={d + " · " + (values.get(d) || 0)}
              className={active === d ? "active" : ""}
            >
              <i
                style={{ height: (100 * (values.get(d) || 0)) / peak + "%" }}
              />
            </div>
          ))}
        </div>
        <input
          aria-label="Inspect day"
          aria-valuetext={active + " · " + (values.get(active) || 0)}
          type="range"
          min="0"
          max={days.length - 1}
          value={days.indexOf(active)}
          onChange={(e) => hover(+e.target.value)}
        />
        <div className="flex">
          <small>{from}</small>
          <small>{to}</small>
        </div>
      </section>
      <p>
        Public page requests count successful HTML loads, including repeat
        visits and refreshes. Offline loads are excluded. Game host requests are
        separate. Opt-in views can overlap these counts. Unique visitors are not
        measured. Public totals start at rollout.
        {!data.publicConnected &&
          " The public counter is unavailable for this report."}
      </p>
      <div className="grid">
        <Table
          title="Online matches"
          head={["Clock", "Started", "Finished"]}
          rows={modes("online_")}
        />
        <Table
          title="Games & puzzles · opt-in"
          head={["Mode", "Started", "Finished"]}
          rows={modes("")}
        />
        <Table
          title="Referrals · opt-in"
          head={["Channel", "Views"]}
          rows={breakdown("page")}
        />
        <Table
          title="Distribution · opt-in"
          head={["Source", "Views"]}
          rows={breakdown("distribution")}
        />
        <Table
          title="Game API"
          head={["Route / status", "Requests", "Mean"]}
          rows={endpoints}
        />
        <section>
          <h2>Return visits · opt-in</h2>
          <b>
            {count("visit")
              ? Math.round((returns * 100) / count("visit")) + "%"
              : "—"}
          </b>
          <p>
            Share of observed browser-days with a prior visit. Counted once each
            UTC day per browser storage area.
          </p>
          {visits.map(([k, v]) => (
            <div key={k} className="flex">
              <span>
                {
                  {
                    new: "First visit",
                    yesterday: "Previous day",
                    week: "2–7 days ago",
                    later: "Over a week ago",
                  }[k]
                }
              </span>
              {fmt(v)}
            </div>
          ))}
          <p>
            Mean visible session{" "}
            {sessions
              ? Math.round(group(rows, "session", "ms") / sessions / 1000) +
                " s"
              : "—"}{" "}
            · ends on hide or exit.
          </p>
        </section>
      </div>
    </>
  );
}
function App() {
  const today = date(Date.now());
  const [range, setRange] = useState([date(Date.now() - 6 * day), today]),
    [from, to] = range;
  const [data, set] = useState(),
    [error, fail] = useState(""),
    [refresh, run] = useState(0),
    [busy, pending] = useState(false);
  const [dark, toggle] = useState(
    () => matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const url = "/api/admin/analytics";
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    const ctrl = new AbortController();
    set(null);
    fail("");
    if (
      !from ||
      !to ||
      to < from ||
      to > today ||
      (Date.parse(to) - Date.parse(from)) / day >= 366
    ) {
      fail("Choose up to 366 days through today.");
      return;
    }
    fetch(url + "?" + new URLSearchParams({ from, to }), {
      signal: ctrl.signal,
      cache: "no-store",
    })
      .then((r) => {
        if (!r.ok)
          throw Error(
            r.status === 403 || r.status === 401
              ? "Owner sign-in required."
              : "Unable to load report. Try refresh.",
          );
        return r.json();
      })
      .then(set)
      .catch((e) => {
        if (!ctrl.signal.aborted) fail(e.message);
      });
    return () => ctrl.abort();
  }, [from, to, refresh]);
  async function change() {
    pending(true);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !data.enabled }),
      });
      if (!res.ok) throw Error();
      run((n) => n + 1);
    } catch {
      fail("Could not change collection.");
    } finally {
      pending(false);
    }
  }
  return (
    <main>
      <header className="flex">
        <strong>
          <img src="/knight.svg" width="36" height="36" alt="" /> Playverse
          Chess
        </strong>
        <span>
          <ShieldCheck size={18} />
          Owner
        </span>
        <button aria-label="Toggle color scheme" onClick={() => toggle(!dark)}>
          {dark ? <Sun /> : <Moon />}
        </button>
      </header>
      <div className="flex">
        <h1>Analytics</h1>
        <button disabled={!data} onClick={() => exportRows(data)}>
          <Download size={16} />
          Export CSV
        </button>
      </div>
      <div className="filters">
        {[1, 7, 30].map((n, i) => {
          const start = date(Date.now() - (n - 1) * day);
          return (
            <button
              key={n}
              aria-pressed={from === start && to === today}
              onClick={() => setRange([start, today])}
            >
              {["Today", "7 days", "30 days"][i]}
            </button>
          );
        })}
        <label>
          From{" "}
          <input
            type="date"
            value={from}
            max={today}
            onChange={(e) => setRange([e.target.value, to])}
          />
        </label>
        <label>
          To{" "}
          <input
            type="date"
            value={to}
            max={today}
            onChange={(e) => setRange([from, e.target.value])}
          />
        </label>{" "}
        UTC
        <button aria-label="Refresh" onClick={() => run((n) => n + 1)}>
          <RefreshCw size={17} />
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p role="status">Loading report…</p>}
      {data && (
        <>
          <Report data={data} />
          <section className="privacy">
            <h2>Privacy controls</h2>
            <p>
              Optional counters are {data.enabled ? "on" : "paused"}. Pausing
              stops new opt-in writes to D1. Operational counts, existing totals
              and separate tag manager preferences are unchanged.
            </p>
            <button disabled={busy} onClick={change}>
              {data.enabled ? "Pause" : "Resume"} optional counters
            </button>
          </section>
        </>
      )}
    </main>
  );
}
createRoot(document.getElementById("admin")).render(<App />);
