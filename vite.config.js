import { platform } from "./platforms/plugin.js";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { defineConfig } from "vite";
const dir = "node_modules/stockfish/";
mkdirSync("public/engine", { recursive: true });
for (const f of readdirSync(dir + "src").filter(
  (n) => n.includes("lite-single") && /\.(js|wasm)$/.test(n),
)) {
  copyFileSync(dir + "src/" + f, "public/engine/fish." + f.split(".").pop());
}
copyFileSync(dir + "Copying.txt", "public/engine/COPYING.txt");
const licenses = [
  "chess.js",
  "lucide-react",
  "react",
  "react-dom",
  "three",
  "@fontsource-variable/manrope",
  "@fontsource-variable/outfit",
  "scheduler",
];
writeFileSync(
  "public/engine/NOTICES.txt",
  licenses
    .map(
      (pkg) =>
        pkg + "\n" + readFileSync("node_modules/" + pkg + "/LICENSE", "utf8"),
    )
    .join("\n\n"),
);
import { handle } from "./worker/index.js";
import { database } from "./tests/db.js";
export default defineConfig(({ mode }) => {
  const portal = platform(mode);
  return {
    ...portal,
    ...(!portal.build && !existsSync(".openai/hosting.json")
      ? {
          build: {
            rollupOptions: { input: ["index.html", "account/index.html"] },
          },
        }
      : {}),
    esbuild: { jsx: "automatic" },
    server: { host: "0.0.0.0", allowedHosts: ["terminal.local"] },
    plugins: [
      ...(portal.plugins || []),
      {
        name: "local-play",
        configureServer(server) {
          const db = database();
          server.middlewares.use("/api/play", async (req, res, next) => {
            try {
              let body = "";
              for await (const chunk of req) body += chunk;
              const origin = req.headers.origin || "http://localhost";
              const request = new Request(origin + "/api/play", {
                method: "POST",
                headers: {
                  "Content-Type": req.headers["content-type"] || "",
                  cookie: req.headers.cookie || "",
                  origin,
                },
                body,
              });
              const reply = await handle(request, db);
              for (const [k, v] of reply.headers)
                res.setHeader(k, v.replace("; Secure", ""));
              res.statusCode = reply.status;
              res.end(await reply.text());
            } catch (e) {
              next(e);
            }
          });
        },
      },
    ],
  };
});
