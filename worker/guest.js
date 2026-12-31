// Cross-origin play is strictly guest-only. Never forward cookies, member
// headers or the identity of a signed-in visitor to another origin.
import { origin } from "../src/catalog.js";
export async function publicGuest(request, db, handle) {
  if (request.headers.get("origin") !== origin)
    return new Response(null, { status: 403 });
  const headers = new Headers({
    "Access-Control-Allow-Origin": origin,
    Vary: "Origin",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Headers": "content-type, x-playverse-seat",
    "Access-Control-Allow-Methods": "POST",
    "Access-Control-Max-Age": "600",
  });
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  if (request.method !== "POST")
    return new Response(null, { status: 405, headers });
  const seat = request.headers.get("x-playverse-seat");
  const safe = new Headers({
    origin: new URL(request.url).origin,
    "content-type": request.headers.get("content-type") || "",
  });
  if (seat && /^[a-f0-9-]{36}$/.test(seat))
    safe.set("cookie", "pvseat=" + seat);
  const response = await handle(
    new Request(request.url, {
      method: "POST",
      headers: safe,
      signal: request.signal,
      body: await request.text(),
    }),
    db,
  );
  const issued = response.headers
    .get("Set-Cookie")
    ?.match(/^pvseat=([a-f0-9-]{36})/);
  if (issued) {
    headers.set("X-Playverse-Seat", issued[1]);
    headers.set("Access-Control-Expose-Headers", "X-Playverse-Seat");
  }
  headers.set("Content-Type", "application/json");
  return new Response(response.body, { headers, status: response.status });
}
