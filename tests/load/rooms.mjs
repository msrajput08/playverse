import { vercel } from "../../src/hosts.js";
import { Miniflare } from "miniflare";
import { build } from "esbuild";
import { origin } from "../../src/catalog.js";
import assert from "node:assert/strict";
import { sign } from "../../worker/push.js";
export async function rooms() {
  const keys = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"],
  );
  const secret = JSON.stringify(
    await crypto.subtle.exportKey("jwk", keys.privateKey),
  );
  const code = await build({
    entryPoints: ["edge/index.js"],
    bundle: true,
    write: false,
    format: "esm",
  });
  const mf = new Miniflare({
    modules: true,
    script: code.outputFiles[0].text,
    compatibilityDate: "2026-07-01",
    host: "127.0.0.1",
    port: 0,
    durableObjects: { ROOMS: { className: "MatchRoom", useSQLite: true } },
    bindings: {
      VERIFY_JWK: JSON.stringify(
        await crypto.subtle.exportKey("jwk", keys.publicKey),
      ),
    },
  });
  const endpoint = origin + "/api/room";
  const open = (ticket, host = origin) =>
    mf.dispatchFetch(endpoint, {
      headers: {
        Upgrade: "websocket",
        Origin: host,
        "Sec-WebSocket-Protocol": "chess.v1, " + ticket,
      },
    });
  const post = (packet) =>
    mf.dispatchFetch(endpoint, { method: "POST", body: packet });
  const ticket = (color, expires = Date.now() + 30000) =>
    sign(secret, { kind: "seat", game: "g", color, expires });
  const seats = new Set();
  async function connect(token, receive, host = origin) {
    const res = await open(token, host);
    assert.equal(res.status, 101);
    assert.equal(res.headers.get("Sec-WebSocket-Protocol"), "chess.v1");
    const socket = res.webSocket;
    seats.add(socket);
    socket.addEventListener("message", (e) => receive(e.data));
    socket.accept();
    return socket;
  }
  async function dispose() {
    for (const s of seats) if (s.readyState === 1) s.close(1000);
    await mf.dispose();
  }
  try {
    assert.equal(
      (await open(await ticket("b"), "https://other.example")).status,
      403,
    );
    assert.equal(
      (await open(await ticket("b", Date.now() - 1000))).status,
      403,
    );
    assert.equal((await post(await ticket("w"))).status, 403);
    const messages = [];
    const ws = await connect(await ticket("w"), (s) => messages.push(s));
    const black = await connect(await ticket("b"), () => {}, vercel);
    const state = await sign(secret, {
      kind: "update",
      game: "g",
      expires: Date.now() + 10000,
      data: { id: "g", color: "b", version: 1, delta: 16 },
    });
    assert.equal((await post(state)).status, 204);
    ws.send(state);
    ws.send("ping");
    for (let i = 0; i < 40 && !messages.includes("pong"); i++)
      await new Promise((r) => setTimeout(r, 25));
    assert.ok(messages.includes("pong"));
    assert.ok(messages.includes('{"both":true}'));
    assert.deepEqual(
      messages
        .filter((m) => m.includes('"state":'))
        .map((m) => JSON.parse(m).state),
      [{ id: "g", color: "w", version: 1, delta: -16 }],
    );
    ws.close(1000);
    black.close(1000);
    console.log(
      "Room access, signed updates, duplicate suppression, relative rating and heartbeat passed",
    );
    return { secret, connect, dispose };
  } catch (err) {
    await dispose();
    throw err;
  }
}
