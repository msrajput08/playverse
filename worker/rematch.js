import { Chess } from "chess.js";
export const windowMs = 90000;

// Only called after checking the original seat. The two seat assignments and
// the result link commit together. No matchmaking queue or client-supplied
// opponent, time control, rating flag or colour participates in the new match.
export async function rematch({
  g,
  color,
  action,
  now,
  db,
  stmt,
  host,
  country,
  clock,
}) {
  if (
    !g.result ||
    now >= g.updated + windowMs ||
    !["offer", "accept", "cancel", "decline"].includes(action)
  )
    return false;
  const other = color === "w" ? "b" : "w";
  if (action === "offer" && g.rematch === color) return true;
  if (action === "offer" && !g.rematch) {
    await stmt(
      `UPDATE matches SET rematch=?, version=version+1
      WHERE id=? AND rematch IS NULL AND result IS NOT NULL AND version=?
      AND (SELECT count(*) FROM players WHERE id IN (?,?) AND active IS NULL AND (queue IS NULL OR ping<?))=2`,
      color,
      g.id,
      g.version,
      g.white,
      g.black,
      now - 45000,
    ).run();
    return true;
  }
  if (action === "cancel" || action === "decline") {
    const expected = action === "cancel" ? color : other;
    if (g.rematch !== expected) return false;
    await stmt(
      "UPDATE matches SET rematch='closed',version=version+1 WHERE id=? AND version=? AND rematch=?",
      g.id,
      g.version,
      expected,
    ).run();
    return true;
  }
  if (g.rematch !== other) return false;
  const id = crypto.randomUUID(),
    fen = new Chess().fen();
  await db.batch([
    stmt(
      `INSERT INTO matches(id,white,black,mode,rated,fen,moves,positions,started,updated,wc,bc,version,rematchOf,host,country)
    SELECT ?,black,white,mode,0,?,'[]',?,?,?,?,?,0,id,?,? FROM matches
    WHERE id=? AND result IS NOT NULL AND rematch=? AND version=?
    AND (SELECT count(*) FROM players WHERE id IN (?,?) AND active IS NULL AND (queue IS NULL OR ping<?))=2
    ON CONFLICT(rematchOf) DO NOTHING`,
      id,
      fen,
      JSON.stringify([fen.split(" ").slice(0, 4).join(" ")]),
      now,
      now,
      clock,
      clock,
      host,
      country,
      g.id,
      other,
      g.version,
      g.white,
      g.black,
      now - 45000,
    ),
    stmt(
      "UPDATE players SET active=?,queue=NULL,inviteRef=NULL WHERE id IN (?,?) AND EXISTS (SELECT 1 FROM matches WHERE id=? AND rematchOf=?)",
      id,
      g.white,
      g.black,
      id,
      g.id,
    ),
    stmt(
      "UPDATE matches SET rematch=?,version=version+1 WHERE id=? AND EXISTS (SELECT 1 FROM matches WHERE id=? AND rematchOf=?)",
      "next:" + id,
      g.id,
      id,
      g.id,
    ),
  ]);
  return true;
}
