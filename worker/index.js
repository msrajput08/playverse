import { rematch, windowMs } from "./rematch.js";
import { friends } from "./friends.js";
import { playerAccess } from "./accounts.js";
import { sign, publish } from "./push.js";
import { replies } from "../src/chatState.js";
import { admin, events, record } from "./metrics.js";
import { origin as gameOrigin, route, pathFor } from "../src/catalog.js";
import { publicGuest } from "./guest.js";
import { screen, assess } from "./fair.js";
import { Chess } from "chess.js";
const pools = { bullet: 60, blitz: 300, rapid: 600 };
const modeFor = (value) =>
  typeof value === "string" && Object.hasOwn(pools, value) ? value : "rapid";
const key = (fen) => fen.split(" ").slice(0, 4).join(" ");
const cookieName = "pvseat";
const invert = (c) => (c === "w" ? "b" : "w");
const json = (body, status = 200, extra = {}) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...extra },
  });

export async function handle(request, db, now = Date.now(), runtime) {
  const url = new URL(request.url);
  if (
    request.method !== "POST" ||
    !request.headers.get("content-type")?.startsWith("application/json") ||
    request.headers.get("origin") !== url.origin
  )
    return json({ error: "Invalid request" }, 403);
  const raw = await request.text();
  if (raw.length > 5000) return json({ error: "Request too large" }, 413);
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return json({ error: "Invalid request" }, 400);
  }
  if (!data || typeof data !== "object")
    return json({ error: "Invalid request" }, 400);
  const playerId = runtime?.playerId;
  const host = runtime?.host ?? "unknown";
  const country = runtime?.country ?? null;
  const member = playerId || request.headers.get("oai-authenticated-user-id");
  const guest = request.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)pvseat=([a-f0-9-]{36})(?:;|$)/)?.[1];
  const uid =
    playerId ??
    (member ? "m:" + member : "g:" + (guest || crypto.randomUUID()));
  const stmt = (q, ...args) => db.prepare(q).bind(...args);
  const player = () => stmt("SELECT * FROM players WHERE id=?", uid).first();
  const fail = (message, code = 400) => json({ error: message }, code);
  // Only direct match operations may skip loading the full player profile.
  // Both read paths still require a matching seat, including guest requests.
  const direct =
    (member || guest) &&
    typeof data.game === "string" &&
    data.game &&
    ["move", "poll", "resign", "offer", "accept", "decline", "room"].includes(
      data.op,
    );
  let snapshot;
  if (direct && data.op === "poll" && Number.isSafeInteger(data.version)) {
    const started = Date.now(),
      initial = now;
    // Keep quiet reads narrow. When a new version arrives, the same read
    // returns its moves and both public seats without another round trip.
    const read = stmt(
      `SELECT m.id,m.white,m.black,m.updated,m.wc,m.bc,m.fen,m.chat,m.version,
      m.mode,m.rated,m.result,m.reason,m.draw,m.delta,m.rematch,
      CASE WHEN m.version<>?1 OR m.result IS NOT NULL THEN m.moves END moves,
      w.alias wa,b.alias ba,w.bullet wb,w.blitz wz,w.rapid wr,b.bullet bb,b.blitz bz,b.rapid br
      FROM matches m
      LEFT JOIN players w ON (m.version<>?1 OR m.result IS NOT NULL) AND w.id=m.white
      LEFT JOIN players b ON (m.version<>?1 OR m.result IS NOT NULL) AND b.id=m.black
      WHERE m.id=?2 AND (m.white=?3 OR m.black=?3)`,
      data.version,
      data.game,
      uid,
    );
    for (let attempt = 0; attempt <= 10; attempt++) {
      const readStarted = Date.now();
      const row = await read.first();
      if (attempt) now = initial + Math.max(0, Date.now() - started);
      if (!row) return fail("Unknown match", 404);
      const turn = row.fen.split(" ")[1],
        elapsed = Math.max(0, now - row.updated);
      const left = row[turn + "c"] - elapsed;
      if (!row.result && left <= 0) break; // Load history for timeout adjudication.
      if (row.version !== data.version || row.result) {
        snapshot = row;
        break;
      }
      const messages = JSON.parse(row.chat);
      const changed = messages.at(-1)?.id !== data.lastChat;
      const watching =
        data.watch === true && (row.white === uid ? "w" : "b") !== turn;
      if (
        !watching ||
        changed ||
        attempt === 10 ||
        now - initial >= 1250 ||
        request.signal?.aborted
      )
        return json({
          same: true,
          elapsed,
          chat: changed ? messages : undefined,
          watching,
        });
      // Count database time towards each interval. Long thinks use fewer reads.
      const period =
        left <= 15000 || row.mode === "bullet"
          ? 62
          : elapsed < 5000
            ? 82
            : elapsed < 15000
              ? 135
              : 220;
      const spent = Date.now() - readStarted;
      await new Promise((resolve) =>
        setTimeout(resolve, Math.min(left, Math.max(12, period - spent))),
      );
    }
  }
  let me = direct ? { active: data.game } : await player();
  if (!me) {
    if (data.op !== "profile")
      return fail("Refresh to start a new session.", 401);
    const alias =
      (member ? "Knight" : "Guest") + "-" + crypto.randomUUID().slice(0, 8);
    await stmt(
      "INSERT INTO players(id,alias,member) VALUES(?,?,?) ON CONFLICT(id) DO NOTHING",
      uid,
      alias,
      +!!member,
    ).run();
    me = await player();
  }
  const extra =
    member || guest
      ? {}
      : {
          "Set-Cookie":
            cookieName +
            "=" +
            uid.slice(2) +
            "; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax; Secure",
        };
  const reply = (value) => json(value, 200, extra);
  const mode = modeFor(data.mode);
  if (data.op === "ranking") {
    const list = await stmt(
      "SELECT alias," +
        mode +
        " rating," +
        mode +
        "Games games FROM players WHERE member=1 AND " +
        mode +
        "Games>0 ORDER BY " +
        mode +
        " DESC, games DESC LIMIT 50",
    ).all();
    let rank = null;
    if (me[mode + "Games"])
      rank =
        1 +
        (
          await stmt(
            "SELECT COUNT(*) n FROM players WHERE " +
              mode +
              "Games>0 AND " +
              mode +
              ">?",
            me[mode],
          ).first()
        ).n;
    return reply({ list: list.results, rank, rating: me[mode] });
  }
  if (data.op === "seen") {
    if (!member) return fail("Sign in to sync", 403);
    const cursor = typeof data.cursor === "string" ? data.cursor : "";
    const rows = (
      await stmt(
        "SELECT fingerprint FROM seen_puzzles WHERE owner=? AND fingerprint>? ORDER BY fingerprint LIMIT 1000",
        uid,
        cursor,
      ).all()
    ).results;
    return reply({
      keys: rows.map((r) => r.fingerprint),
      next: rows.length === 1000 ? rows.at(-1).fingerprint : null,
    });
  }
  if (data.op === "save") {
    if (!member) return fail("Sign in to sync", 403);
    const { level, solved, wins, deep = 0, daily } = data;
    if (
      ![level, solved, wins, deep].every(
        (v) => Number.isSafeInteger(v) && v >= 0 && v < 1e9,
      )
    )
      return fail("Invalid values");
    const goodDaily =
      daily &&
      daily.day === new Date(now).toISOString().slice(0, 10) &&
      Array.isArray(daily.list) &&
      daily.list.length <= 5 &&
      daily.list.every((x) => typeof x === "boolean") &&
      typeof daily.missed === "boolean";
    await stmt(
      `UPDATE players SET progress=json_set(progress,
        '$.level',max(?,coalesce(json_extract(progress,'$.level'),1)),
        '$.solved',max(?,coalesce(json_extract(progress,'$.solved'),0)),
        '$.wins',max(?,coalesce(json_extract(progress,'$.wins'),0)),
        '$.deep',max(?,coalesce(json_extract(progress,'$.deep'),0))) WHERE id=?`,
      level,
      solved,
      wins,
      deep,
      uid,
    ).run();
    if (goodDaily)
      await stmt(
        `UPDATE players SET progress=json_set(progress,'$.daily',json(?))
    WHERE id=? AND (coalesce(json_extract(progress,'$.daily.day'),'')!=?
    OR json_array_length(progress,'$.daily.list')<?
    OR (json_array_length(progress,'$.daily.list')=? AND ?=1))`,
        JSON.stringify({
          day: daily.day,
          list: daily.list,
          missed: daily.missed,
        }),
        uid,
        daily.day,
        daily.list.length,
        daily.list.length,
        +daily.missed,
      ).run();
    if (typeof data.puzzle === "string" && /^[a-f0-9]{16}$/.test(data.puzzle)) {
      await stmt(
        "INSERT OR IGNORE INTO seen_puzzles(id,owner,fingerprint) VALUES(?,?,?)",
        uid + "." + data.puzzle,
        uid,
        data.puzzle,
      ).run();
    }
    return reply({ ok: true });
  }
  const profile = () => ({
    member: !!member,
    alias: me.alias,
    cacheKey: me.cacheKey || me.alias,
    progress: JSON.parse(me.progress),
    ratings: Object.fromEntries(Object.keys(pools).map((k) => [k, me[k]])),
  });
  if (data.op === "profile") return reply({ ...profile(), active: me.active });
  if (["rename", "friends", "addFriend", "friendAction"].includes(data.op))
    return friends(db, stmt, me, data, now, reply, fail);
  if (data.op === "history") {
    const matches = await stmt(
      "SELECT id,mode,result,reason,delta,updated,white=? as light FROM matches WHERE (white=? OR black=?) AND result IS NOT NULL ORDER BY updated DESC LIMIT 25",
      uid,
      uid,
      uid,
    ).all();
    return reply(matches.results);
  }
  // A private invitation is a single host seat. Only the challenger claims it,
  // and the two seats are bound atomically. A private room never awards Elo.
  if (!me.active && data.op === "invite") {
    const ticket = mode + ":private:" + crypto.randomUUID();
    const ref = data.friend;
    if (ref !== undefined && (!member || typeof ref !== "string" || !ref))
      return fail("Invalid friend.", 403);
    const result = await stmt(
      `UPDATE players SET queue=?,ping=?,inviteRef=? WHERE id=? AND active IS NULL
       AND (? IS NULL OR EXISTS (SELECT 1 FROM friendships WHERE ref=? AND state='accepted'
         AND ? IN (sender,recipient))) RETURNING id`,
      ticket,
      now,
      ref ?? null,
      uid,
      ref ?? null,
      ref ?? null,
      uid,
    ).first();
    if (!result) return fail("Friend unavailable.", 409);
    me = await player();
  }
  if (!me.active && data.op === "claim") {
    if (
      typeof data.invite !== "string" ||
      !/^(bullet|blitz|rapid):private:[0-9a-f-]{36}$/.test(data.invite)
    )
      return fail("Invalid invitation");
    const ticket = data.invite,
      clock = ticket.split(":")[0],
      ms = pools[clock] * 1000;
    const gid = crypto.randomUUID(),
      fen = new Chess().fen(),
      white = parseInt(gid[0], 16) % 2 === 0;
    await db.batch([
      stmt(
        `INSERT INTO matches(id,white,black,mode,rated,fen,moves,positions,started,updated,wc,bc,version,host,country,waitMs)
      SELECT ?,${white ? "a.id,b.id" : "b.id,a.id"},?,0,?,'[]',?,?,?,?,?,0,?,?,NULL
      FROM players a JOIN players b ON a.id!=b.id
      WHERE a.id=? AND a.active IS NULL AND b.active IS NULL AND b.queue=? AND b.ping>?
      AND (b.inviteRef IS NULL OR EXISTS (SELECT 1 FROM friendships f WHERE f.ref=b.inviteRef
        AND f.state='accepted' AND a.id IN (f.sender,f.recipient) AND b.id IN (f.sender,f.recipient))) LIMIT 1`,
        gid,
        clock,
        fen,
        JSON.stringify([key(fen)]),
        now,
        now,
        ms,
        ms,
        host,
        country,
        uid,
        ticket,
        now - 45000,
      ),
      stmt(
        "UPDATE players SET active=?,queue=NULL,inviteRef=NULL WHERE id IN (SELECT white FROM matches WHERE id=? UNION SELECT black FROM matches WHERE id=?)",
        gid,
        gid,
        gid,
      ),
    ]);
    me = await player();
    if (!me.active)
      return fail(
        me.queue === ticket
          ? "Open this link in a different browser or on another device."
          : "This invitation was used or the host left. Ask for a new link.",
        409,
      );
  }
  if (data.op === "cancel") {
    await stmt(
      "UPDATE players SET queue=NULL,inviteRef=NULL WHERE id=?",
      uid,
    ).run();
    me = await player();
  }
  if (!me.active && ["join", "poll"].includes(data.op) && !data.game) {
    if (data.op === "join") {
      if (data.rated && !member)
        return fail("Sign in to play rated games.", 403);
      await stmt(
        "UPDATE players SET queue=?,ping=?,queuedAt=?,inviteRef=NULL WHERE id=? AND active IS NULL",
        mode + (data.rated ? ":rated" : ":open"),
        now,
        now,
        uid,
      ).run();
      me = await player();
    }
    if (me.queue?.includes(":private:")) {
      await stmt(
        "UPDATE players SET ping=? WHERE id=? AND queue=?",
        now,
        uid,
        me.queue,
      ).run();
      me = await player();
    } else if (me.queue) {
      const q = me.queue,
        clock = modeFor(q.split(":")[0]),
        ms = pools[clock] * 1000;
      const gid = crypto.randomUUID(),
        fen = new Chess().fen(),
        white = parseInt(gid[0], 16) % 2 === 0;
      // Both seats are claimed within the same transaction as the pairing.
      await db.batch([
        stmt("UPDATE players SET ping=? WHERE id=? AND queue=?", now, uid, q),
        stmt(
          `INSERT INTO matches(id,white,black,mode,rated,fen,moves,positions,started,updated,wc,bc,version,host,country,waitMs)
 SELECT ?,${white ? "a.id,b.id" : "b.id,a.id"},?,?,?,'[]',?,?,?,?,?,0,?,?,CASE WHEN b.queuedAt IS NULL THEN NULL ELSE max(0,?-b.queuedAt) END
 FROM players a JOIN players b ON a.queue=b.queue AND a.id!=b.id
 WHERE a.id=? AND a.queue=? AND a.active IS NULL AND b.active IS NULL AND b.ping>?
 ORDER BY abs(a.${clock}-b.${clock}),b.ping LIMIT 1`,
          gid,
          clock,
          +q.endsWith(":rated"),
          fen,
          JSON.stringify([key(fen)]),
          now,
          now,
          ms,
          ms,
          host,
          country,
          now,
          uid,
          q,
          now - 10000,
        ),
        stmt(
          "UPDATE players SET active=?,queue=NULL,inviteRef=NULL WHERE id IN (SELECT white FROM matches WHERE id=? UNION SELECT black FROM matches WHERE id=?)",
          gid,
          gid,
          gid,
        ),
      ]);
      me = await player();
    }
  }
  const id = data.game || me.active;
  if (!id)
    return reply({
      waiting: !!me.queue,
      invite: me.queue?.includes(":private:") ? me.queue : null,
    });
  if (typeof id !== "string") return fail("Unknown match");
  const get = () =>
    stmt(
      `SELECT m.*,w.alias wa,b.alias ba,w.bullet wb,w.blitz wz,w.rapid wr,b.bullet bb,b.blitz bz,b.rapid br
      FROM matches m JOIN players w ON m.white=w.id JOIN players b ON m.black=b.id
      WHERE m.id=? AND (m.white=? OR m.black=?)`,
      id,
      uid,
      uid,
    ).first();
  let g = snapshot || (await get());
  if (!g) return fail("Unknown match", 404);
  const color = g.white === uid ? "w" : "b",
    side = g.fen.split(" ")[1];
  if (data.op === "room") {
    if (
      !runtime?.key ||
      (g.result && (data.after !== true || now >= g.updated + windowMs))
    )
      return fail("Room unavailable", 409);
    return reply({
      ticket: await sign(runtime.key, {
        kind: "seat",
        game: id,
        color,
        expires: Date.now() + (g.result ? g.updated + windowMs - now : 1800000),
      }),
    });
  }
  if (data.op === "rematch") {
    if (
      !(await rematch({
        g,
        color,
        action: data.action,
        now,
        db,
        stmt,
        host,
        country,
        clock: pools[modeFor(g.mode)] * 1000,
      }))
    )
      return fail("Rematch unavailable", 409);
    const version = g.version;
    g = await get();
    if (
      !g.rematch ||
      (data.action === "accept" &&
        !g.rematch.startsWith("next:") &&
        g.version === version)
    )
      return fail("Opponent unavailable", 409);
  }
  // Match chat never changes the chess position version or turn clock.
  const chat = JSON.parse(g.chat);
  if (data.op === "chat-report") {
    const message = chat.find(
      (m) => m.id === data.message && m.color !== color,
    );
    if (!message) return fail("Message unavailable", 404);
    await stmt(
      "INSERT OR IGNORE INTO chat_reports(id,game,subject,reporter,created,message) VALUES(?,?,?,?,?,?)",
      id + ":" + message.id,
      id,
      color === "w" ? g.black : g.white,
      uid,
      now,
      JSON.stringify(message),
    ).run();
    return reply({ ok: true });
  }
  if (data.op === "chat") {
    if (g.result || now - g.updated >= g[side + "c"])
      return fail("Chat closed", 409);
    const text =
      typeof data.text === "string"
        ? data.text
            .normalize("NFKC")
            .replace(
              /[\u0000-\u001f\u007f-\u009f\u200b\u202a-\u202e\u2066-\u2069]/gu,
              " ",
            )
            .trim()
        : "";
    if (!text || text.length > 160) return fail("Use 1–160 characters");
    if (
      /@|https?:|www\.|\b[\w-]+\.[a-z]{2,}\b|(?:\p{N}[\s()+-]*){7}/iu.test(text)
    )
      return fail("Avoid links and contact details");
    const own = chat.filter((m) => m.color === color);
    if (
      own.length &&
      (now - own.at(-1).time < 2000 ||
        own.filter((m) => now - m.time < 30000).length >= 6)
    )
      return fail("Please slow down", 429);
    const updated = [
      ...chat.slice(-19),
      {
        color,
        time: now,
        id: crypto.randomUUID(),
        text,
        ...(data.quick === true && replies.includes(text)
          ? { quick: true }
          : {}),
      },
    ];
    const saved = await stmt(
      "UPDATE matches SET chat=? WHERE id=? AND chat=? AND result IS NULL RETURNING id",
      JSON.stringify(updated),
      id,
      g.chat,
    ).first();
    if (!saved) return fail("Please send again", 409);
    const packet =
      data.stream === true
        ? await publish(runtime, id, { chat: updated })
        : undefined;
    return reply({ ok: true, chat: updated, packet });
  }
  if (
    data.op === "poll" &&
    data.version === g.version &&
    !g.result &&
    now - g.updated < g[side + "c"]
  ) {
    return reply({
      same: true,
      chat: data.lastChat === chat.at(-1)?.id ? undefined : chat,
      elapsed: Math.max(0, now - g.updated),
    });
  }
  if (data.op === "report") {
    if (!member || !g.rated || !g.result)
      return fail("Only completed rated matches can be reported.", 403);
    const subject = color === "w" ? g.black : g.white;
    await stmt(
      "INSERT OR IGNORE INTO fair_review (id,game,subject,mode,created,`trigger`,evidence) VALUES(?,?,?,?,?,?,?)",
      id + ":" + subject,
      id,
      subject,
      g.mode,
      now,
      "opponent",
      JSON.stringify(
        assess(
          JSON.parse(g.samples).filter(
            (s) => s && s.ply % 2 === (color === "w" ? 1 : 0),
          ),
        ),
      ),
    ).run();
    return reply({ ok: true });
  }
  const white = { alias: g.wa, bullet: g.wb, blitz: g.wz, rapid: g.wr },
    black = { alias: g.ba, bullet: g.bb, blitz: g.bz, rapid: g.br };
  const m = modeFor(g.mode);
  if (!g.result) {
    const remaining = g[side + "c"] - Math.max(0, now - g.updated);
    const change = ["move", "resign", "offer", "accept", "decline"].includes(
      data.op,
    );
    if (change && data.version !== g.version)
      return fail("Position changed. Updating board…", 409);
    if (change || remaining <= 0) {
      const end = (winner, reason) => {
        g.result = winner;
        g.reason = reason;
      };
      const chess = new Chess(g.fen);
      if (remaining <= 0) {
        g[side + "c"] = 0;
        const material = chess
          .board()
          .flat()
          .filter((c) => c && c.color !== side && c.type !== "k");
        end(material.length ? invert(side) : "draw", "Time expired");
      } else if (data.op === "resign") end(invert(color), "Resignation");
      else if (data.op === "offer") {
        if (g.draw === "declined")
          return fail("Play a move before offering again");
        if (g.draw) return fail("Draw already offered");
        g.draw = color;
      } else if (data.op === "accept" || data.op === "decline") {
        if (g.draw !== invert(color)) return fail("No offer");
        // Clear on the next legal move. Neither player can spam the same position.
        if (data.op === "decline") g.draw = "declined";
        else end("draw", "Agreement");
      } else {
        if (color !== side) return fail("Wait for your turn");
        const { from, to, promotion } = data;
        if (
          ![from, to].every(
            (v) => typeof v === "string" && /^[a-h][1-8]$/.test(v),
          )
        )
          return fail("Invalid move");
        let move;
        try {
          move = chess.move({
            from,
            to,
            promotion: ["r", "b", "n", "q"].includes(promotion)
              ? promotion
              : "q",
          });
        } catch {
          return fail("Illegal move");
        }
        const positions = JSON.parse(g.positions),
          moves = JSON.parse(g.moves);
        if (g.rated) {
          const samples = JSON.parse(g.samples);
          const sample = screen(
            new Chess(g.fen),
            move.lan,
            moves.length,
            Math.max(0, now - g.updated),
          );
          if (sample) {
            samples.push(sample);
            g.samples = JSON.stringify(samples);
          }
        }
        moves.push(move.lan);
        g.fen = chess.fen();
        positions.push(key(g.fen));
        g.positions = JSON.stringify(positions);
        g.moves = JSON.stringify(moves);
        g[side + "c"] = remaining;
        g.updated = now;
        if (g.draw !== color) g.draw = null;
        if (chess.isCheckmate()) end(color, "Checkmate");
        else if (chess.isStalemate()) end("draw", "Stalemate");
        else if (chess.isInsufficientMaterial())
          end("draw", "Insufficient material");
        else if (chess.isDrawByFiftyMoves()) end("draw", "50-move rule");
        else if (positions.filter((x) => x === key(g.fen)).length >= 3)
          end("draw", "Repetition");
      }
      if (g.result) {
        if (remaining > 0 && data.op !== "move") g[side + "c"] = remaining;
        g.updated = now;
        // No points for an abandoned start or repeated rating trades.
        if (g.rated && JSON.parse(g.moves).length < 2) {
          g.reason += " · Unrated start";
          g.rated = 0;
        } else if (g.rated) {
          const previous = await stmt(
            `SELECT count(*) n FROM matches WHERE rated=1 AND result IS NOT NULL AND mode=? AND updated>?
          AND ((white=? AND black=?) OR (white=? AND black=?))`,
            m,
            now - 86400000,
            g.white,
            g.black,
            g.black,
            g.white,
          ).first();
          if (previous.n >= 3) {
            g.reason += " · Daily pairing limit";
            g.rated = 0;
          }
        }
      }
      const nonce = crypto.randomUUID();
      let delta =
        g.rated && g.result
          ? Math.round(
              32 *
                ((g.result === "draw" ? 0.5 : g.result === "w" ? 1 : 0) -
                  1 / (1 + 10 ** ((black[m] - white[m]) / 400))),
            )
          : 0;
      const writes = [
        stmt(
          "UPDATE matches SET samples=?,fen=?,moves=?,positions=?,updated=?,wc=?,bc=?,version=version+1,result=?,reason=?,nonce=?,delta=?,draw=?,rated=? WHERE id=? AND version=? AND result IS NULL" +
            (g.result ? "" : " RETURNING *"),
          g.samples,
          g.fen,
          g.moves,
          g.positions,
          g.updated,
          g.wc,
          g.bc,
          g.result,
          g.reason,
          nonce,
          delta,
          g.draw,
          g.rated,
          id,
          g.version,
        ),
      ];
      if (g.result) {
        if (g.rated) {
          for (const [parity, subject] of [g.white, g.black].entries()) {
            const summary = assess(
              JSON.parse(g.samples).filter((v) => v.ply % 2 === parity),
            );
            if (summary.flag)
              writes.push(
                stmt(
                  "INSERT OR IGNORE INTO fair_review(id,game,subject,mode,created,`trigger`,evidence) SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM matches WHERE id=? AND nonce=?)",
                  id + ":" + subject,
                  id,
                  subject,
                  g.mode,
                  now,
                  "automatic",
                  JSON.stringify(summary),
                  id,
                  nonce,
                ),
              );
          }
        }
        for (const who of [g.white, g.black])
          writes.push(
            stmt(
              `UPDATE players SET active=NULL,${m}=${m}+?,${m}Games=${m}Games+? WHERE id=? AND active=? AND EXISTS(SELECT 1 FROM matches WHERE id=? AND nonce=?)`,
              who === g.white ? delta : -delta,
              g.rated,
              who,
              id,
              id,
              nonce,
            ),
          );
      }
      if (g.result) {
        await db.batch(writes);
        g = await get();
      } else {
        // A concurrent update can win the conditional write. Report its
        // actual snapshot instead of acknowledging an uncommitted move.
        g = (await writes[0].first()) || (await get());
      }
    }
  }
  const view = {
    id,
    version: g.version,
    chat: JSON.parse(g.chat),
    mode: g.mode,
    rated: g.rated,
    color,
    fen: g.fen,
    moves: JSON.parse(g.moves),
    result: g.result,
    ...(g.result
      ? {
          rematch: g.rematch,
          rematchMs: Math.max(0, g.updated + windowMs - now),
        }
      : {}),
    reason: g.reason,
    draw: g.draw === "declined" ? null : g.draw,
    declined: g.draw === "declined",
    delta: g.delta * (color === "w" ? 1 : -1),
    white: white.alias,
    black: black.alias,
    wr: white[m],
    br: black[m],
    wc: g.wc,
    bc: g.bc,
    elapsed: g.result ? 0 : Math.max(0, now - g.updated),
  };
  if (
    data.stream === true &&
    ["move", "offer", "accept", "decline", "resign", "rematch"].includes(
      data.op,
    )
  )
    view.packet = await publish(runtime, id, view);
  return reply(view);
}
export default {
  async fetch(request, env, ctx) {
    const u = new URL(request.url);
    const path = u.pathname.replace(/\/$/, "");
    if (path === "/admin/analytics" || path === "/api/admin/analytics")
      return admin(request, env, () => DASHBOARD).catch(
        () =>
          new Response("Unavailable", {
            status: 503,
            headers: { "Cache-Control": "no-store" },
          }),
      );
    if (path === "/api/events") return events(request, env.DB);
    const host =
      request.headers.get("x-pv-website") === "vercel"
        ? "vercel"
        : request.headers.get("origin") === gameOrigin
          ? "cloudflare"
          : "legacy";
    const country =
      host === "cloudflare" && /^[A-Z]{2}$/.test(request.cf?.country)
        ? request.cf.country
        : null;
    const account = path === "/api/account" || path === "/api/member";
    const api = account || path === "/api/play" || path === "/api/guest";
    const page =
      request.method === "GET" &&
      (path === "" ||
        path === "/index.html" ||
        path === "/embed" ||
        (route(u.pathname).index >= 0 &&
          u.pathname ===
            pathFor(route(u.pathname).lang, route(u.pathname).index)));
    const start = Date.now();
    const play = (req, db, playerId) =>
      handle(req, db, Date.now(), {
        key: env.PLAYVERSE_ROOM_SIGNING_KEY,
        ctx,
        playerId,
        host,
        country,
      });
    let res;
    try {
      res = account
        ? await playerAccess(request, env, play)
        : api
          ? await (path === "/api/play"
              ? play(request, env.DB)
              : publicGuest(request, env.DB, play))
          : await serve(request, env, u);
    } catch {
      res = json({ error: "Service unavailable. Please retry." }, 503);
    }
    if (ctx?.waitUntil && (page || (api && request.method === "POST")))
      ctx.waitUntil(
        record(
          env.DB,
          page ? "page" : account ? "play" : path.slice(5),
          res.status,
          Date.now() - start,
          host,
        ).catch(() => {}),
      );
    return res;
  },
};
async function serve(request, env, u) {
  if (u.pathname === "/" || u.pathname === "/index.html")
    return new Response(HOME, {
      headers: {
        "content-type": "text/html;charset=utf-8",
        "cache-control": "no-cache",
      },
    });
  const { index, lang } = route(u.pathname);
  if (index >= 0 && u.pathname === pathFor(lang, index) && env.ASSETS) {
    u.pathname += "index.html";
    const response = await env.ASSETS.fetch(new Request(u, request));
    if (response.ok) return response;
    return new Response(HOME, {
      headers: { "Content-Type": "text/html;charset=utf-8" },
    });
  }
  return env.ASSETS
    ? env.ASSETS.fetch(request)
    : new Response("Not found", { status: 404 });
}
