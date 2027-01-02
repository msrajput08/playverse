// Player accounts are independent of hosting identity and never confer admin access.
import { origin } from "../src/catalog.js";
const encoder = new TextEncoder();
const hex = (bytes) =>
  Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
const random = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const digest = async (s) =>
  hex(await crypto.subtle.digest("SHA-256", encoder.encode(s)));
const reply = (body, status = 200) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
const reject = (status = 400) =>
  reply({ error: "Account request failed" }, status);
const statement = (db, sql, ...args) => db.prepare(sql).bind(...args);
const lifetime = 14 * 86400000;

async function derive(proof, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(proof),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations: 100000,
      hash: "SHA-256",
    },
    key,
    256,
  );
}
export async function throttle(db, bucket, now, max) {
  const entry = await statement(
    db,
    `INSERT INTO login_attempts (bucket,count,expires) VALUES (?,1,?)
   ON CONFLICT(bucket) DO UPDATE SET count=CASE WHEN expires<=? THEN 1 ELSE count+1 END,
   expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING count`,
    bucket,
    now + 600000,
    now,
    now,
  ).first();
  return entry.count <= max;
}
export async function playerAccess(req, env, play, now = Date.now()) {
  if (
    req.method !== "POST" ||
    req.headers.get("origin") !== origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return reject(403);
  const db = env.DB;
  const token = req.headers.get("x-pv-session") || "";
  const session = /^[a-f0-9]{64}$/.test(token) ? await digest(token) : null;
  const query = (sql, ...args) => statement(db, sql, ...args);
  if (new URL(req.url).pathname === "/api/member") {
    if (!session) return reply({ expired: true }, 401);
    const row = await query(
      `SELECT s.player FROM player_sessions s JOIN player_logins l
      ON l.player=s.player AND l.generation=s.generation WHERE s.digest=? AND s.expires>?`,
      session,
      now,
    ).first();
    if (!row) return reply({ expired: true }, 401);
    // Explicitly discard all incoming identity headers, cookies and body claims.
    return play(
      new Request(req.url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: new URL(req.url).origin,
        },
        body: await req.text(),
        signal: req.signal,
      }),
      db,
      row.player,
    );
  }
  if (Number(req.headers.get("content-length")) > 1500) return reject(413);
  const raw = await req.text();
  if (raw.length > 1500) return reject(413);
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return reject();
  }
  const op = data?.op;
  if (op === "logout") {
    if (session)
      await query("DELETE FROM player_sessions WHERE digest=?", session).run();
    return reply({ ok: true });
  }
  if (!["register", "login", "reset"].includes(op) || !env.PLAYER_KEY)
    return reject(env.PLAYER_KEY ? 400 : 503);
  const email =
    typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof data.proof !== "string" ||
    !/^[0-9a-f]{64}$/.test(data.proof)
  )
    return reject();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(env.PLAYER_KEY),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
  const mac = async (s) =>
    hex(await crypto.subtle.sign("HMAC", key, encoder.encode(s)));
  const lookup = await mac("mail/" + email);
  if (!(await throttle(db, lookup, now, 10))) return reject(429);
  const row = await query(
    "SELECT * FROM player_logins WHERE lookup=?",
    lookup,
  ).first();
  const salt = op === "login" && row ? row.salt : random(16);
  const value = encoder.encode(
    "password/" + lookup + "/" + hex(await derive(data.proof, salt)),
  );
  const verifier = hex(await crypto.subtle.sign("HMAC", key, value));
  const player = row?.player || "e:" + crypto.randomUUID();
  let generation = row?.generation || 1;
  let code;
  if (op === "login") {
    const bytes = Uint8Array.from(
      (row?.verifier || "0".repeat(64)).match(/../g),
      (x) => parseInt(x, 16),
    );
    if (!(await crypto.subtle.verify("HMAC", key, bytes, value)) || !row)
      return reject(401);
  } else {
    code = random(16).match(/.{4}/g).join("-");
    const recovery = await mac(
      "reset/" + lookup + "/" + code.replaceAll("-", ""),
    );
    if (op === "register") {
      const created = await query(
        `INSERT INTO player_logins(lookup,player,salt,verifier,recovery,generation)
      VALUES(?,?,?,?,?,1) ON CONFLICT(lookup) DO NOTHING RETURNING player`,
        lookup,
        player,
        salt,
        verifier,
        recovery,
      ).first();
      if (!created) return reject(409);
    } else {
      const provided =
        typeof data.code === "string"
          ? data.code.toLowerCase().replace(/[-\s]/g, "")
          : "";
      const previous = await mac("reset/" + lookup + "/" + provided);
      const changed = await query(
        `UPDATE player_logins SET recovery=?,salt=?,verifier=?,generation=generation+1
         WHERE lookup=? AND recovery=? RETURNING generation`,
        recovery,
        salt,
        verifier,
        lookup,
        previous,
      ).first();
      if (!changed || !row) return reject(401);
      generation = changed.generation;
    }
  }
  const issued = random(32);
  await db.batch([
    query(
      "DELETE FROM player_sessions WHERE digest=? OR (player=? AND generation<?)",
      session,
      player,
      generation,
    ),
    query(
      "DELETE FROM player_sessions WHERE digest IN (SELECT digest FROM player_sessions WHERE expires<=? LIMIT 50)",
      now,
    ),
    query(
      "DELETE FROM login_attempts WHERE bucket IN (SELECT bucket FROM login_attempts WHERE expires<=? LIMIT 50)",
      now,
    ),
    query(
      "INSERT INTO player_sessions(digest,player,generation,expires) VALUES(?,?,?,?)",
      await digest(issued),
      player,
      generation,
      now + lifetime,
    ),
  ]);
  return reply({ issued, code });
}
