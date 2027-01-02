import { readFileSync } from "node:fs";
import { origin as cloudflare } from "../src/catalog.js";
import { vercel } from "../src/hosts.js";
import { frontendProxy } from "../edge/frontend.js";
import assert from "node:assert/strict";

export const split = process.argv.includes("--vercel");
export const origin = split ? vercel : cloudflare;
export const dir = split ? "dist/vercel" : "dist/client";
const config = JSON.parse(readFileSync("vercel.json", "utf8"));
// Reproduce only the exact public route mappings. All traffic stays local.
export function rewrite(request, env, worker) {
  const url = new URL(request.url);
  const rule = config.rewrites.find((r) => r.source === url.pathname);
  assert.equal(url.origin, vercel);
  assert.ok(rule);
  assert.equal(new URL(rule.destination).origin, cloudflare);
  return frontendProxy(
    new Request(rule.destination, request),
    env,
    async (url, opts) => worker.fetch(new Request(url, opts), env),
  );
}
