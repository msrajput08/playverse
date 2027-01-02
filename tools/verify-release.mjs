import { execFileSync } from "node:child_process";
import { origin } from "../src/catalog.js";
import { vercel } from "../src/hosts.js";

const expected =
  process.argv[2] ||
  execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
if (!/^[a-f0-9]{40}$/.test(expected))
  throw Error("Supply a full Git commit SHA");
for (const [target, base] of Object.entries({ vercel, cloudflare: origin })) {
  try {
    const get = async (path) => {
      const r = await fetch(base + path, {
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      if (!r.ok) throw Error(path + " returned HTTP " + r.status);
      return r;
    };
    const data = await (await get("/release.json?ref=" + expected)).json();
    if (data.target !== target || data.commit !== expected)
      throw Error("Unexpected release " + JSON.stringify(data));
    const html = await (await get("/")).text();
    if (
      !html.includes('rel="canonical" href="' + base + '/"') ||
      !html.includes('src="/assets/')
    )
      throw Error("Unexpected homepage");
    console.log(target, expected, "OK");
  } catch (error) {
    process.exitCode = 1;
    console.error(target, error.message);
  }
}
