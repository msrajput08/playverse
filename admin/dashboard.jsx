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
  const [q, search] = useState(""),
    [sort, setSort] = useState(null),
    [page, jump] = useState(0);
  const list = rows.filter((r) =>
    r.join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  if (sort)
    list.sort(
      (a, b) =>
        String(a[sort.col]).localeCompare(String(b[sort.col]), "en", {
          numeric: true,
        }) * sort.dir,
    );
  const last = Math.max(0, Math.ceil(list.length / 8) - 1),
    i = Math.min(last, page);
  return (
    <section>
      <h2>{title}</h2>
      {(rows.length > 5 || q) && (
        <input
          type="search"
          aria-label={"Search " + title}
          placeholder="Filter rows"
          value={q}
          onChange={(e) => {
            search(e.target.value);
            jump(0);
          }}
        />
      )}
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {head.map((h, col) => (
                <th
                  key={h}
                  aria-sort={
                    sort?.col === col
                      ? sort.dir === 1
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <button
                    className="sort"
                    onClick={() => {
                      jump(0);
                      setSort({ col, dir: sort?.col === col ? -sort.dir : 1 });
                    }}
                  >
                    {h} {sort?.col === col ? (sort.dir === 1 ? "↑" : "↓") : "↕"}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.length ? (
              list.slice(i * 8, i * 8 + 8).map((row) => (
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
      {last > 0 && (
        <div className="flex">
          <button disabled={!i} onClick={() => jump(i - 1)}>
            Previous
          </button>
          {i + 1} / {last + 1}
          <button disabled={i === last} onClick={() => jump(i + 1)}>
            Next
          </button>
        </div>
      )}
    </section>
  );
}
function exportRows({ from, to, rows, cloudflare, site, timezone, details }) {
  const csv = [
    [
      timezone + " day or range",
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
  for (const r of details)
    csv.push([
      from + " to " + to,
      "Operations",
      "Game cohort",
      [
        r.site,
        r.country,
        r.mode,
        r.outcome,
        r.result,
        r.replay ? "rematch" : "initial",
        r.guests + " guest seats",
      ].join(" / "),
      r.n,
      r.duration,
    ]);
  for (const row of csv)
    row.unshift(
      row === csv[0] ? "Site" : row[1] === "Cloudflare" ? "worker" : site,
    );
  if (cloudflare.status === "Connected")
    for (const key of ["requests", "errors"])
      csv.push([
        "Worker-wide",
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
            r
              .map(
                (v) =>
                  '"' +
                  String(v)
                    .replace(/^[=+@-]/, "'$&")
                    .replace(/"/g, '""') +
                  '"',
              )
              .join(","),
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
  session: "Visible sessions",
  view: "Page views",
};
function Report({ data }) {
  const { rows, from, to, elapsed, cloudflare } = data;
  const [metric, select] = useState("view"),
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
      <Insights {...{ data, count, breakdown }} />
      <div className="summary">
        <span>
          <Activity size={17} /> D1 responded · report {elapsed} ms
        </span>
        <span>
          Report generated{" "}
          {new Date(data.generated).toLocaleString("en-GB", {
            timeZone: data.timezone === "IST" ? "Asia/Kolkata" : "UTC",
          })}{" "}
          {data.timezone}
        </span>
        <span>
          Mean API{" "}
          {api ? Math.round(group(rows, "api", "ms") / api) + " ms" : "—"}
        </span>
        <span>
          4xx {rate("4xx")} · 5xx {rate("5xx")}
        </span>
        <span>
          Shared Worker ·{" "}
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
        <label>
          Explore{" "}
          <select value={metric} onChange={(e) => select(e.target.value)}>
            {Object.entries(measures).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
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
        Public requests are successful Cloudflare HTML responses in UTC. Page
        views are anonymous visible page loads. Opt-in visits count browser
        storage areas once per UTC day. Combined totals can include the same
        person on two sites. Games belong to the host that completed pairing.
        Older unattributed records appear in All Websites in UTC.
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
  const [site, scope] = useState("all"),
    [tz, zone] = useState("UTC"),
    [interval, auto] = useState(0);
  const now = Date.now() + (tz === "IST" ? 19800000 : 0);
  const today = date(now),
    d = new Date(now),
    week = now - ((d.getUTCDay() + 6) % 7) * day,
    month = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
  const ranges = {
    Yesterday: [date(now - day), date(now - day)],
    "This week": [date(week), today],
    "This month": [date(month), today],
    "Previous month": [
      date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)),
      date(month - day),
    ],
    "90 days": [date(now - 89 * day), today],
  };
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
    if (interval) {
      const id = setInterval(() => {
        if (!document.hidden) run((x) => x + 1);
      }, interval * 1000);
      return () => clearInterval(id);
    }
  }, [interval]);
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
    fetch(url + "?" + new URLSearchParams({ from, to, site, tz }), {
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
  }, [from, to, refresh, site, tz]);
  async function backup(){
    pending(true);
    try{
      const res=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json","x-pv-export":"snapshot"},body:JSON.stringify({action:"backup"}),cache:"no-store"});
      if(!res.ok || !res.headers.get("content-disposition"))throw Error();
      const a=document.createElement("a");
      a.download="playverse-private-"+Date.now()+".json";a.href=URL.createObjectURL(await res.blob());a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    }catch{fail("No backup downloaded. Check owner access and snapshot limits.")}
    finally{pending(false)}
  }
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
        <select
          aria-label="Website"
          value={site}
          onChange={(e) => scope(e.target.value)}
        >
          <option value="all">All Websites</option>
          <option value="vercel">Vercel Only</option>
          <option value="cloudflare">Cloudflare Only</option>
        </select>
        <select
          aria-label="Time zone"
          value={tz}
          onChange={(e) => {
            zone(e.target.value);
            const end = date(
              Date.now() + (e.target.value === "IST" ? 19800000 : 0),
            );
            if (to === today)
              setRange([
                date(Date.parse(end) - (Date.parse(to) - Date.parse(from))),
                end,
              ]);
          }}
        >
          <option>UTC</option>
          <option>IST</option>
        </select>
        <select
          aria-label="Auto refresh"
          value={interval}
          onChange={(e) => auto(+e.target.value)}
        >
          <option value="0">Manual refresh</option>
          <option value="60">Every minute</option>
          <option value="300">Every 5 min</option>
        </select>
        <select
          aria-label="Other periods"
          value=""
          onChange={(e) =>
            setRange(ranges[e.target.value] || [data?.earliest || today, today])
          }
        >
          <option value="" disabled>
            Other periods
          </option>
          {Object.keys(ranges).map((k) => (
            <option key={k}>{k}</option>
          ))}
          <option
            disabled={
              !data?.earliest ||
              Date.parse(today) - Date.parse(data.earliest) >= 366 * day
            }
          >
            All time
          </option>
        </select>
        {[1, 7, 30].map((n, i) => {
          const start = date(now - (n - 1) * day);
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
        {tz}
        <button aria-label="Refresh" onClick={() => run((n) => n + 1)}>
          <RefreshCw size={17} />
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!data && !error && (
        <p role="status" className="loading">
          Loading report…
        </p>
      )}
      {data && (
        <>
          <Report data={data} />
          <details><summary>Database backup</summary>
          <p>Confidential export with player information, chat history and password verification records. Save only to private encrypted storage. Keep this file out of Git.</p>
          <button onClick={backup} disabled={busy}>Download private snapshot</button></details>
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

function Insights({ data, count, breakdown }) {
  const { details, rows, previous } = data;
  const total = (key) => details.reduce((n, r) => n + (r[key] || 0), 0);
  const finished = details.filter((r) => r.result).reduce((n, r) => n + r.n, 0);
  const groupDetails = (key) => {
    const m = new Map();
    for (const r of details) {
      const k = key(r);
      m.set(k, (m.get(k) || 0) + r.n);
    }
    return [...m];
  };
  const growth = (k) =>
    previous[k] ? ((count(k) / previous[k] - 1) * 100).toFixed(1) + "%" : "—";
  const kpis = [
    ["Page views", fmt(count("view")), growth("view") + " vs prior period"],
    ["Visitor days", fmt(count("visit")), "Opt-in · UTC"],
    ["Active seats", fmt(data.activeSeats), "In unfinished games now"],
    [
      "Rematches",
      fmt(details.reduce((n, r) => n + (r.replay ? r.n : 0), 0)),
      "Same opponent · casual",
    ],
    [
      "Average duration",
      finished ? Math.round(total("duration") / finished / 1000) + " s" : "—",
      "Completed from starts",
    ],
    [
      "Queue wait",
      total("waits")
        ? Math.round(total("wait") / total("waits") / 100) / 10 + " s"
        : "—",
      "Earlier player · public games",
    ],
    [
      "Online starts",
      fmt(count("online_start")),
      growth("online_start") + " vs prior period",
    ],
    ["API requests", fmt(count("api")), growth("api") + " vs prior period"],
  ];
  const tables = [
    ["Website of pairing", groupDetails((r) => r.site)],
    ["Results", groupDetails((r) => r.outcome)],
    ["Game type", groupDetails((r) => (r.rated ? "Rated" : "Casual"))],
    [
      "Participant mix",
      groupDetails((r) => ["Two members", "Mixed", "Two guests"][r.guests]),
    ],
    [
      "Outcomes",
      groupDetails(
        (r) =>
          ({ w: "White wins", b: "Black wins", draw: "Draw" })[r.result] ||
          "Unfinished",
      ),
    ],
    ["Match country · available only", groupDetails((r) => r.country)],
    ...Object.entries({
      page_country: "Page views by country",
      visit_country: "Visitor days by country",
      start_country: "Gameplay by country",
      browser: "Browsers",
      os: "Operating systems",
      device: "Devices",
      campaign: "Campaigns",
      difficulty: "Computer levels",
      failed: "Wrong puzzle moves",
      link: "Real-time connections",
      cohort: "Returns since first visit",
      active: "First visits in period",
      ad_request: "Ad requests",
      ad_load: "Ad scripts loaded",
      ad_error: "Ad scripts failed",
    }).map(([k, title]) => [title + " · opt-in", breakdown(k)]),
  ];
  const puzzles = ["daily", "ladder", "deep", "challenge"].map((k) => {
    const value = (metric, key = "total") =>
      group(
        rows.filter((r) => r.segment === k),
        metric,
        key,
      );
    const solved = value("finish"),
      n = value("start");
    return [
      k,
      n,
      solved,
      value("failed"),
      n ? ((100 * solved) / n).toFixed(1) + "%" : "—",
      solved ? Math.round(value("finish", "ms") / solved / 1000) + " s" : "—",
    ];
  });
  return (
    <>
      <div className="signals">
        {kpis.map(([key, value, note]) => (
          <section key={key}>
            <small>{key}</small>
            <strong>{value}</strong>
            <small>{note}</small>
          </section>
        ))}
      </div>
      {data.cloudflare.status === "Connected" &&
        data.from === data.to &&
        data.timezone === "UTC" && (
          <p>
            Worker requests · {(data.cloudflare.requests / 1000).toFixed(1)}% of
            the 100,000 daily free-plan reference. Other Workers may use the
            same allowance.{" "}
            {data.cloudflare.requests >= 80000 ? "Approaching the limit." : ""}
          </p>
        )}
      <details>
        <summary>Audience, gameplay and ad breakdowns</summary>
        <p>
          Starts and completions are counted independently. A solve may belong
          to an earlier start. Unknown countries are shown as —. Ad loads are
          script events only. Provider impressions, CPM, CTR and earnings are
          unavailable.
        </p>
        <Table
          title="Puzzles · opt-in"
          head={[
            "Mode",
            "Starts",
            "Solved",
            "Mistakes",
            "Solved / starts",
            "Mean",
          ]}
          rows={puzzles}
        />
        <div className="grid">
          {tables.map(([title, list]) => (
            <Table
              key={title}
              title={title}
              head={["Segment", "Count"]}
              rows={list}
            />
          ))}
        </div>
      </details>
    </>
  );
}
