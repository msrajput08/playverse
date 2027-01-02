// Explicit allowlist. No environment variables, raw passwords, or session cookies.
// One bounded D1 batch gives a consistent point-in-time export, or fails closed.
export const tables = [
  "players",
  "player_logins",
  "player_sessions",
  "matches",
  "friendships",
  "chat_reports",
  "counters",
  "fair_review",
  "login_attempts",
  "preferences",
  "seen_puzzles",
  "observations",
];
export async function snapshot(db) {
  const results = await db.batch(
    tables.flatMap((t) => [
      db.prepare("SELECT count(*) n FROM " + t),
      db.prepare("SELECT * FROM " + t + " LIMIT 10000"),
    ]),
  );
  const records = {},
    counts = {};
  for (const [i, t] of tables.entries()) {
    const n = results[i * 2].results[0].n;
    const rows = results[i * 2 + 1].results;
    if (n !== rows.length) throw Error("Snapshot exceeds interactive limit");
    counts[t] = n;
    records[t] = rows;
  }
  return {
    format: "playverse-d1-7",
    at: new Date().toISOString(),
    counts,
    records,
  };
}
