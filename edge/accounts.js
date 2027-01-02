import { origin } from "../src/catalog.js";
import { service } from "../src/hosts.js";

const headers = {
  "Content-Type": "application/json",
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const failed = (status) =>
  Response.json({ error: "Account request failed" }, { status, headers });
function cookies(res, token) {
  const opts =
    "; Secure; SameSite=Lax; Path=/; Max-Age=" + (token ? 1209600 : 0);
  res.headers.append(
    "Set-Cookie",
    "__Host-pv-session=" + token + "; HttpOnly" + opts,
  );
  // Random public change marker for stale tabs. Never used as credentials.
  res.headers.append(
    "Set-Cookie",
    "__Host-pv-change=" + (token ? crypto.randomUUID() : "") + opts,
  );
  return res;
}

export async function proxy(req, env, send = fetch, site = "cloudflare") {
  const path = new URL(req.url).pathname;
  if (
    req.method !== "POST" ||
    req.headers.get("origin") !== origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return failed(403);
  const auth = path === "/api/account";
  const cookie = req.headers.get("cookie") || "";
  const token = cookie.match(
    /(?:^|;\s*)__Host-pv-session=([a-f0-9]{64})(?:;|$)/,
  )?.[1];
  const marker = cookie.match(
    /(?:^|;\s*)__Host-pv-change=([a-f0-9-]{36})(?:;|$)/,
  )?.[1];
  if (!auth) {
    if (!token || !marker)
      return Response.json({ expired: true }, { status: 401, headers });
    if (req.headers.get("x-pv-change") !== marker) return failed(401);
  }
  const limit = auth ? 1500 : 10000;
  if (Number(req.headers.get("content-length")) > limit) return failed(413);
  const body = await req.text();
  if (body.length > limit) return failed(413);
  let op;
  if (auth) {
    try {
      op = JSON.parse(body)?.op;
    } catch {
      return failed(400);
    }
    if (!["login", "logout", "register", "reset"].includes(op))
      return failed(400);
    if (op !== "logout" && env.SIGN_IN_LIMIT) {
      const result = await env.SIGN_IN_LIMIT.limit({
        key: req.headers.get("CF-Connecting-IP") || "unknown",
      });
      if (!result.success) return failed(429);
    }
  }
  try {
    const upstream = await send(service + path, {
      method: "POST",
      body,
      redirect: "manual",
      signal: req.signal,
      headers: {
        origin,
        "x-pv-website": site,
        "Content-Type": "application/json",
        ...(token ? { "x-pv-session": token } : {}),
      },
    });
    if (
      (upstream.status >= 300 && upstream.status < 400) ||
      !upstream.headers.get("Content-Type")?.includes("application/json")
    )
      return failed(502);
    if (!auth) {
      const result = new Response(upstream.body, {
        headers,
        status: upstream.status,
      });
      // Late responses must never clear the newer login of another tab.
      return result;
    }
    if (!upstream.ok) return failed(upstream.status);
    const { issued, code } = await upstream.json();
    if (op === "logout")
      return cookies(Response.json({ ok: true }, { headers }), "");
    if (typeof issued !== "string" || !/^[a-f0-9]{64}$/.test(issued))
      return failed(502);
    return cookies(Response.json({ ok: true, code }, { headers }), issued);
  } catch {
    return failed(503);
  }
}
