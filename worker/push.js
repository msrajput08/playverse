import { origin } from "../src/catalog.js";

// The authority is the only holder of the signing key. A ticket can subscribe
// to one game but cannot authenticate a move or create a state update.
const encoder = new TextEncoder();
function encode(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
export async function sign(key, payload) {
  const signing = await crypto.subtle.importKey(
    "jwk",
    JSON.parse(key),
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const bytes = encoder.encode(JSON.stringify(payload));
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    signing,
    bytes,
  );
  return encode(bytes) + "." + encode(new Uint8Array(signature));
}
export async function publish(runtime, game, data) {
  if (!runtime?.key) return;
  try {
    const packet = await sign(runtime.key, {
      kind: "update",
      game,
      expires: Date.now() + 15000,
      data,
    });
    // A direct server push and a signed socket copy can race. Never delay
    // the move response for the public host or depend on outbound access.
    runtime.ctx?.waitUntil?.(
      fetch(origin + "/api/room", {
        method: "POST",
        body: packet,
        redirect: "error",
        signal: AbortSignal.timeout(2500),
      })
        .then((r) => r.body?.cancel())
        .catch(() => {}),
    );
    return packet;
  } catch {
    return undefined;
  }
}
