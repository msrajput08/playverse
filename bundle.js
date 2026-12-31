import { build } from "esbuild";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
const js = (
  await build({
    entryPoints: ["admin/dashboard.jsx"],
    bundle: true,
    minify: true,
    write: false,
    platform: "browser",
    define: { "process.env.NODE_ENV": '"production"' },
  })
).outputFiles[0].text;
const dashboard = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Analytics · Playverse Chess</title><style>${readFileSync("admin/style.css", "utf8")}</style></head><body><div id="admin"></div><script>${js}</script></body></html>`;
await build({
  entryPoints: ["worker/index.js"],
  bundle: true,
  platform: "browser",
  format: "esm",
  target: "es2022",
  outfile: "dist/server/index.js",
  define: {
    DASHBOARD: JSON.stringify(dashboard),
    HOME: JSON.stringify(readFileSync("dist/client/index.html", "utf8")),
  },
});
if (existsSync(".openai/hosting.json")) {
  mkdirSync("dist/.openai", { recursive: true });
  copyFileSync(".openai/hosting.json", "dist/.openai/hosting.json");
}
