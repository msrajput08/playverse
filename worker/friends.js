import { throttle } from "./accounts.js";

// The relationship ref is opaque. Only the two participants may act on it.
// A fresh request gets a fresh ref, invalidating any old game invitation.
export async function friends(db, stmt, me, data, now, reply, fail) {
  const uid = me.id;
  if (!me.member) return fail("Sign in to manage friends.", 403);
  const name = typeof data.name === "string" ? data.name.trim() : "";
  const key = name.toLowerCase();
  if (data.op === "rename") {
    if (
      !/^[a-zA-Z][a-zA-Z0-9_]{2,19}$/.test(name) ||
      /^(?:admin|playverse|support|moderator|system|staff)/.test(key)
    )
      return fail("Choose another username.");
    if (!(await throttle(db, "rename:" + uid, now, 6)))
      return fail("Try again later.", 429);
    const saved = await stmt(
      "UPDATE OR IGNORE players SET cacheKey=coalesce(cacheKey,alias),alias=?,username=? WHERE id=? RETURNING alias,cacheKey",
      name,
      key,
      uid,
    ).first();
    return saved ? reply(saved) : fail("Username taken.", 409);
  }
  if (data.op === "friends") {
    const list = await stmt(
      `SELECT f.ref,p.alias,
        CASE WHEN f.state='pending' THEN CASE WHEN f.recipient=? THEN 'incoming' ELSE 'outgoing' END ELSE f.state END AS status,
        CASE WHEN f.state='accepted' AND p.inviteRef=f.ref AND p.ping>? AND p.active IS NULL THEN p.queue END AS invite
      FROM friendships f JOIN players p ON p.id=CASE WHEN f.sender=? THEN f.recipient ELSE f.sender END
      WHERE (f.sender=? OR f.recipient=?) AND f.state!='closed'
        AND (f.state!='blocked' OR f.sender=?)
      ORDER BY f.updated DESC`,
      uid,
      now - 45000,
      uid,
      uid,
      uid,
      uid,
    ).all();
    return reply(list.results);
  }
  if (data.op === "addFriend") {
    if (!(await throttle(db, "friend:" + uid, now, 15)))
      return fail("Try again later.", 429);
    // The initial generated Knight alias also works before a name is chosen.
    const other = /^knight-[0-9a-f]{8}$/.test(key)
      ? await stmt(
          "SELECT id FROM players WHERE alias=? AND member=1",
          "Knight-" + key.slice(7),
        ).first()
      : await stmt(
          "SELECT id FROM players WHERE username=? AND member=1",
          key,
        ).first();
    if (!other || other.id === uid) return fail("Could not send request.", 409);
    const pair = JSON.stringify([uid, other.id].sort());
    const added = await stmt(
      `INSERT INTO friendships(pair,ref,sender,recipient,state,updated)
      VALUES (?,?,?,?,'pending',?)
      ON CONFLICT(pair) DO UPDATE SET sender=excluded.sender,recipient=excluded.recipient,
        state='pending',ref=excluded.ref,updated=excluded.updated
      WHERE friendships.state='closed' AND friendships.updated<=? RETURNING ref`,
      pair,
      crypto.randomUUID(),
      uid,
      other.id,
      now,
      now - 86400000,
    ).first();
    return added ? reply({ ok: true }) : fail("Could not send request.", 409);
  }
  const ref = typeof data.ref === "string" ? data.ref : "";
  const rules = {
    accept: ["accepted", "state='pending' AND recipient=?"],
    decline: ["closed", "state='pending' AND recipient=?"],
    cancel: ["closed", "state='pending' AND sender=?"],
    remove: ["closed", "state='accepted' AND ? IN (sender,recipient)"],
    unblock: ["closed", "state='blocked' AND sender=?"],
  };
  let changed;
  if (data.action === "block") {
    changed = await stmt(
      `UPDATE friendships SET state='blocked',updated=?,
       recipient=CASE WHEN sender=? THEN recipient ELSE sender END, sender=?
       WHERE ref=? AND ? IN (sender,recipient) AND state IN ('pending','accepted') RETURNING ref`,
      now,
      uid,
      uid,
      ref,
      uid,
    ).first();
  } else if (Object.hasOwn(rules, data.action)) {
    const [state, condition] = rules[data.action];
    changed = await stmt(
      "UPDATE friendships SET state=?,updated=? WHERE ref=? AND " +
        condition +
        " RETURNING ref",
      state,
      data.action === "unblock" ? now - 86400000 : now,
      ref,
      uid,
    ).first();
  }
  return changed ? reply({ ok: true }) : fail("Request unavailable.", 409);
}
