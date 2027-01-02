const day = 86400000;
export const iso = (t) => new Date(t).toISOString().slice(0, 10);
export function observe(
  db,
  host,
  metric,
  segment,
  ms = 0,
  optional = false,
  time = Date.now(),
) {
  return db
    .prepare(
      `INSERT INTO observations(bucket,host,metric,segment,total,ms)
    SELECT ?,?,?,?,1,? WHERE ${optional ? "coalesce((SELECT enabled FROM preferences WHERE name='optional'),1)" : "1"}
    ON CONFLICT(bucket,host,metric,segment) DO UPDATE SET total=total+1, ms=ms+excluded.ms`,
    )
    .bind(Math.floor(time / 1800000) * 1800000, host, metric, segment, ms);
}
export async function report(db, start, end, offset, site) {
  const q = (s, ...v) => db.prepare(s).bind(...v);
  const prev = start - (end - start);
  const scope = site === "all" ? "" : " AND host=?";
  const args = site === "all" ? [] : [site];
  const period = (col) => `date((${col}+${offset})/1000,'unixepoch')`;
  const series = (col, metric, where = "") =>
    q(
      `SELECT ${period(col)} day, mode segment,'${metric}' metric,count(*) total,0 ms FROM matches WHERE ${col}>=? AND ${col}<? ${where} ${scope} GROUP BY 1,2`,
      prev,
      end,
      ...args,
    );
  const [counts, starts, ends, old, config, details, online, first] =
    await Promise.all([
      q(
        `SELECT ${period("bucket")} day,metric,segment,sum(total) total,sum(ms) ms FROM observations WHERE bucket>=? AND bucket<? ${scope} GROUP BY 1,2,3 ORDER BY 1`,
        prev,
        end,
        ...args,
      ).all(),
      series("started", "online_start").all(),
      series("updated", "online_finish", " AND result IS NOT NULL").all(),
      !offset && site === "all"
        ? q(
            "SELECT * FROM counters WHERE day BETWEEN ? AND ?",
            iso(prev),
            iso(end - day),
          ).all()
        : { results: [] },
      q(
        "SELECT coalesce((SELECT enabled FROM preferences WHERE name='optional'),1) enabled WHERE ?=1",
        1,
      ).first(),
      q(
        `SELECT mode,coalesce(host,'legacy') site, coalesce(country,'—') country, rated, (rematchOf IS NOT NULL) replay,
      CASE WHEN result IS NULL THEN CASE WHEN updated+max(wc,bc)<? THEN 'Overdue' ELSE 'In progress' END
       ELSE coalesce(substr(reason,1,instr(reason||' · ',' · ')-1),'Completed') END outcome,
      coalesce(result,'') result, (white LIKE 'g:%')+(black LIKE 'g:%') guests,
      count(*) n,sum(case when result is not null then max(0,updated-started) else 0 end) duration,sum(waitMs) wait,count(waitMs) waits
      FROM matches WHERE started>=? AND started<? ${scope} GROUP BY 1,2,3,4,5,6,7,8`,
        Date.now(),
        start,
        end,
        ...args,
      ).all(),
      q(
        `SELECT count(*) n FROM matches WHERE started>? AND result IS NULL AND updated+max(wc,bc)>? ${scope}`,
        Date.now() - day,
        Date.now(),
        ...args,
      ).first(),
      q(
        "SELECT min(t) first FROM (SELECT min(bucket) t FROM observations UNION ALL SELECT min(started) FROM matches UNION ALL SELECT min(unixepoch(day)*1000) FROM counters) WHERE ?=1",
        1,
      ).first(),
    ]);
  const rows = [
    ...old.results,
    ...counts.results,
    ...starts.results,
    ...ends.results,
  ];
  const from = iso(start + offset);
  const previous = {};
  for (const r of rows)
    if (r.day < from) previous[r.metric] = (previous[r.metric] || 0) + r.total;
  return {
    rows: rows.filter((r) => r.day >= from),
    previous,
    enabled: !!config.enabled,
    details: details.results,
    activeSeats: online.n * 2,
    earliest: first.first ? iso(first.first + offset) : null,
    site,
    timezone: offset ? "IST" : "UTC",
    generated: Date.now(),
  };
}
