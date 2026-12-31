const scripts = {
  playgama: "https://bridge.playgama.com/v2/stable/playgama-bridge.js",
  itch: null,
  poki: "https://game-cdn.poki.com/scripts/v2/poki-sdk.js",
  crazygames: "https://sdk.crazygames.com/crazygames-sdk-v3.js",
  y8: null,
  gamepix: "https://integration.gamepix.com/sdk/v3/gamepix.sdk.js",
  gamedistribution: null,
};
export function platform(mode) {
  if (!Object.hasOwn(scripts, mode)) return {};
  const sdk = scripts[mode];
  return {
    base: "./",
    build: { target: "es2022", modulePreload: false },
    define: {
      "import.meta.env.PORTAL": JSON.stringify(mode),
      "import.meta.env.Y8_APP_ID": JSON.stringify(process.env.Y8_APP_ID || ""),
      "import.meta.env.GD_GAME_ID": JSON.stringify(
        process.env.GD_GAME_ID || "",
      ),
    },
    plugins: [
      {
        name: "portal-entry",
        transformIndexHtml: {
          order: "pre",
          handler: () =>
            `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Playverse Chess</title></head><body style="margin:0;background:#0c0d13;color:white"><div id="root"></div><script type="module" src="/platforms/main.js"></script></body></html>`,
        },
      },
      {
        name: "portal-sdk",
        transformIndexHtml(html) {
          return sdk
            ? html.replace(
                "<head>",
                "<head>" +
                  (mode === "gamepix"
                    ? "<script>window.GamePixConfig={lifecycle:'manual'}</script>"
                    : "") +
                  '<script src="' +
                  sdk +
                  '"></script>',
              )
            : html;
        },
      },
    ],
  };
}
