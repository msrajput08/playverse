import { build } from "vite";
import { execFileSync } from "node:child_process";
import { rmSync, copyFileSync, writeFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
const targets = [
  "playgama",
  "itch",
  "crazygames",
  "poki",
  "gamepix",
  "y8",
  "gamedistribution",
];
const arg = process.argv[2];
if (arg && !targets.includes(arg)) throw Error("Unknown portal");
for (const mode of arg ? [arg] : targets) {
  const dir = "dist/" + mode;
  await build({
    mode,
    logLevel: "error",
    build: { outDir: dir, emptyOutDir: true },
  });
  for (const name of [
    "robots.txt",
    "sitemap.xml",
    "manifest.webmanifest",
    "sw.js",
  ])
    rmSync(dir + "/" + name, { force: true });
  if (mode === "playgama")
    copyFileSync(
      "platforms/playgama-bridge-config.json",
      dir + "/playgama-bridge-config.json",
    );
  const html = readFileSync(dir + "/index.html", "utf8");
  if (/(?:href|src)="\//.test(html) || /googletagmanager|chatgpt/i.test(html))
    throw Error("Unsafe portal entry");
  if (
    mode === "playgama" &&
    !html.match(
      /<head><script src="https:\/\/bridge.playgama.com\/v2\/stable\/playgama-bridge.js"><\/script>/,
    )
  )
    throw Error("SDK load order");
  writeFileSync(
    dir + "/engine/SOURCE.txt",
    "Stockfish.js 17.1 · GPL-3.0\nUnmodified lite single threaded files renamed fish.js and fish.wasm.\nSource and build instructions https://github.com/nmrugg/stockfish.js/tree/602fd7e1a571a2be71f242942db90483731f2a1f\n",
  );
  const out = resolve("dist/PlayVerse-" + mode + ".zip");
  rmSync(out, { force: true });
  execFileSync("zip", ["-q", "-X", "-r", out, "."], { cwd: dir });
  console.log(out);
}
