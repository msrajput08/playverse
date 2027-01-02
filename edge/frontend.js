import { origin } from "../src/catalog.js";
import { service, vercel } from "../src/hosts.js";
import { proxy } from "./accounts.js";

// Vercel only rewrites four paths. Never proxy arbitrary destinations or
// trust client identity headers. The browser keeps first-party session cookies.
export async function frontendProxy(req, env, send = fetch) {
  const endpoint = new URL(req.url).pathname.slice("/api/frontend/".length);
  const h = req.headers;
  const fail = (status) =>
    Response.json(
      { error: "Request unavailable" },
      { status, headers: { "Cache-Control": "private, no-store" } },
    );
  if (
    !["account", "member", "guest", "events"].includes(endpoint) ||
    req.method !== "POST" ||
    h.get("origin") !== vercel ||
    (h.has("sec-fetch-site") && h.get("sec-fetch-site") !== "same-origin") ||
    h.get("content-type") !== "application/json"
  )
    return fail(403);
  const path = "/api/" + endpoint;
  const headers = new Headers({ origin, "Content-Type": "application/json" });
  const copy = (key) => {
    if (h.has(key)) headers.set(key, h.get(key));
  };
  if (endpoint === "account" || endpoint === "member") {
    copy("cookie");
    copy("x-pv-change");
    copy("cf-connecting-ip");
    const limit = endpoint === "account" ? 1500 : 10000;
    if (Number(h.get("content-length")) > limit) return fail(413);
    return proxy(
      new Request(origin + path, {
        method: "POST",
        headers,
        body: req.body,
        duplex: "half",
        signal: req.signal,
      }),
      env,
      send,
    );
  }
  if (endpoint === "guest") copy("x-playverse-seat");
  else {
    copy("sec-gpc");
    copy("dnt");
  }
  if (Number(h.get("content-length")) > 5000) return fail(413);
  try {
    const body = await req.text();
    if (body.length > 5000) return fail(413);
    const res = await send(service + path, {
      method: "POST",
      headers,
      body,
      redirect: "manual",
      signal: req.signal,
    });
    if (res.status >= 300 && res.status < 400) return fail(502);
    if (
      endpoint === "guest" &&
      !res.headers.get("content-type")?.includes("application/json")
    )
      return fail(502);
    const out = new Headers({
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Type": "application/json",
    });
    if (endpoint === "guest" && res.headers.has("x-playverse-seat"))
      out.set("x-playverse-seat", res.headers.get("x-playverse-seat"));
    return new Response(res.body, { status: res.status, headers: out });
  } catch {
    return fail(503);
  }
}
