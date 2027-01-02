import { usage } from "./usage.js";
import { frontendProxy } from "./frontend.js";
import { proxy } from "./accounts.js";
// Public asset host and hibernating, read-only match fanout. This Worker
// never has a D1 binding, an identity gateway or the authority's private key.
import { increment, isPage, readTotals } from "./traffic.js";
export { PageTotals } from "./traffic.js";
import { origin } from "../src/catalog.js";
import { service, vercel } from "../src/hosts.js";
const publicKey = {
  key_ops: ["verify"],
  ext: true,
  kty: "EC",
  x: "GFO4A0xX4lkhxYu_rBq4_tVDC_6fTLWR92wW_bfE2D0",
  y: "-Twxt_1VDFUOssOkuktQzEuse_sVSaOkkl_wjyNbE5w",
  crv: "P-256",
};
const decode = (s) =>
  Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) =>
    c.charCodeAt(0),
  );
const denied = () => new Response(null, { status: 403 });
async function verify(raw, kind, env) {
  if (typeof raw !== "string" || raw.length > 48000) return;
  try {
    const [encoded, sig, extra] = raw.split(".");
    if (extra !== undefined || !encoded || !sig) return;
    const bytes = decode(encoded);
    const key = await crypto.subtle.importKey(
      "jwk",
      env.VERIFY_JWK ? JSON.parse(env.VERIFY_JWK) : publicKey,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"],
    );
    if (
      !(await crypto.subtle.verify(
        { name: "ECDSA", hash: "SHA-256" },
        key,
        decode(sig),
        bytes,
      ))
    )
      return;
    const msg = JSON.parse(new TextDecoder().decode(bytes));
    if (
      msg.kind === kind &&
      (kind === "totals" || typeof msg.game === "string") &&
      msg.expires > Date.now()
    )
      return msg;
  } catch {}
}
export default {
  async fetch(req, env, ctx) {
    const path = new URL(req.url).pathname;
    if (path === "/api/view" || path === "/api/frontend/view") {
      const site = path === "/api/view" ? origin : vercel;
      if (
        req.method !== "POST" ||
        req.headers.get("origin") !== site ||
        req.headers.get("content-type") !== "application/json" ||
        req.headers.get("sec-fetch-site") === "cross-site"
      )
        return denied();
      if (req.headers.get("dnt") === "1" || req.headers.get("sec-gpc") === "1")
        return new Response(null, { status: 204 });
      return fetch(service + "/api/events", {
        method: "POST",
        redirect: "error",
        headers: {
          origin,
          "content-type": "application/json",
          "x-pv-view": "1",
          "x-pv-website": site === vercel ? "vercel" : "cloudflare",
        },
        body: '{"view":true}',
      });
    }
    if (path.startsWith("/api/frontend/")) return frontendProxy(req, env);
    if (path === "/api/account" || path === "/api/member")
      return proxy(req, env);
    if (path === "/account/" || path === "/account/index.html") {
      const asset = await env.ASSETS.fetch(req);
      const res = new Response(asset.body, asset);
      res.headers.set("Cache-Control", "private, no-store");
      res.headers.set("Referrer-Policy", "no-referrer");
      res.headers.set(
        "Content-Security-Policy",
        "default-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'; object-src 'none'",
      );
      return res;
    }
    if (path === "/api/page-totals") {
      const auth = req.headers.get("Authorization");
      if (
        req.method !== "GET" ||
        !auth?.startsWith("Bearer ") ||
        auth.length > 1024
      )
        return denied();
      const scope = await verify(auth.slice(7), "totals", env);
      if (!scope) return denied();
      if (!scope.usage) return readTotals(env, scope);
      const [rows, cloudflare] = await Promise.all([
        readTotals(env, scope).then((r) => r.json()),
        usage(env, scope.start, scope.end),
      ]);
      return Response.json(
        { rows, cloudflare },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    if (path !== "/api/room") {
      const res = await env.ASSETS.fetch(req);
      if (isPage(req, path, res))
        ctx.waitUntil(
          increment(env).catch(() => console.warn("Page counter unavailable")),
        );
      return res;
    }
    if (!env.ROOMS) return new Response(null, { status: 503 });
    let claim;
    if (
      req.method === "GET" &&
      req.headers.get("Upgrade")?.toLowerCase() === "websocket"
    ) {
      if (![origin, service, vercel].includes(req.headers.get("Origin")))
        return denied();
      const [protocol, ticket] = (
        req.headers.get("Sec-WebSocket-Protocol") || ""
      ).split(/,\s*/);
      if (protocol !== "chess.v1" || !ticket || ticket.length > 1024)
        return denied();
      claim = await verify(ticket, "seat", env);
    } else if (req.method === "POST") {
      const len = Number(req.headers.get("Content-Length"));
      if (!req.body || len > 48000) return denied();
      const reader = req.body.getReader();
      const decoder = new TextDecoder();
      let packet = "",
        size = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 48000) {
          reader.cancel();
          return denied();
        }
        packet += decoder.decode(value, { stream: true });
      }
      claim = await verify(packet + decoder.decode(), "update", env);
    }
    if (!claim) return denied();
    const room = env.ROOMS.get(env.ROOMS.idFromName(claim.game));
    // Construct a new internal request. No cookies, tickets or untrusted
    // identity headers cross into the room.
    return claim.kind === "seat"
      ? room.fetch("https://room/join", {
          headers: { Upgrade: "websocket", "X-Seat": JSON.stringify(claim) },
        })
      : room.fetch("https://room/event", {
          method: "POST",
          body: JSON.stringify(claim),
        });
  },
};
export class MatchRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair("ping", "pong"),
    );
  }
  seats() {
    return this.ctx.getWebSockets().filter((ws) => {
      if (ws.readyState !== 1) return false;
      if (ws.deserializeAttachment().expires > Date.now()) return true;
      ws.close(1008, "Expired");
      return false;
    });
  }
  presence(exclude) {
    const seats = this.seats().filter((s) => s !== exclude);
    const both =
      new Set(seats.map((s) => s.deserializeAttachment().color)).size === 2;
    for (const ws of seats)
      try {
        ws.send(JSON.stringify({ both }));
      } catch {}
  }
  broadcast(event) {
    const data = event.data;
    for (const ws of this.seats()) {
      const seat = ws.deserializeAttachment();
      if (seat.game !== event.game) continue;
      const board = !!data.id;
      if (board && data.version <= seat.version) continue;
      if (!board && seat.chat === data.chat.at(-1)?.id) continue;
      const payload = board
        ? {
            ...data,
            color: seat.color,
            delta: data.color === seat.color ? data.delta : -data.delta,
          }
        : data;
      try {
        ws.send(JSON.stringify({ state: payload }));
        if (board) seat.version = data.version;
        else seat.chat = data.chat.at(-1)?.id;
        ws.serializeAttachment(seat);
      } catch {}
    }
  }
  async fetch(req) {
    if (req.method === "POST") {
      this.broadcast(await req.json());
      return new Response(null, { status: 204 });
    }
    const seat = JSON.parse(req.headers.get("X-Seat"));
    if (
      this.seats().filter((w) => w.deserializeAttachment().color === seat.color)
        .length >= 3
    )
      return denied();
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ ...seat, version: -1 });
    this.presence();
    return new Response(null, {
      status: 101,
      webSocket: client,
      headers: { "Sec-WebSocket-Protocol": "chess.v1" },
    });
  }
  async webSocketMessage(ws, raw) {
    const seat = ws.deserializeAttachment();
    const msg = await verify(raw, "update", this.env);
    if (!msg || seat.game !== msg.game || seat.expires <= Date.now()) {
      ws.close(1008, "Invalid event");
      return;
    }
    this.broadcast(msg);
  }
  webSocketClose(ws) {
    this.presence(ws);
  }
  webSocketError(ws) {
    this.presence(ws);
  }
}
