import { build } from "esbuild";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
await build({
  entryPoints: ["worker/index.js"],
  bundle: true,
  platform: "browser",
  format: "esm",
  target: "es2022",
  outfile: "dist/server/index.js",
  define: {
    HOME: JSON.stringify(readFileSync("dist/client/index.html", "utf8")),
  },
});
if (existsSync(".openai/hosting.json")) {
  mkdirSync("dist/.openai", { recursive: true });
  copyFileSync(".openai/hosting.json", "dist/.openai/hosting.json");
}
