import { origin } from "../src/catalog.js";

// Public build inputs. No credentials, ad loader or ad slots.
export function publishing({ pages, managed, guest, env = process.env }) {
  let base = origin;
  if (pages) {
    let host = env.PLAYVERSE_PAGES_HOST?.trim().toLowerCase();
    // Deployment URLs can have a hash or branch prefix. Keep the stable host.
    if (!host && env.CF_PAGES_URL) {
      const deployment = new URL(env.CF_PAGES_URL);
      if (deployment.protocol === "https:")
        host = deployment.hostname.split(".").slice(-3).join(".");
    }
    if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.pages\.dev$/.test(host || ""))
      throw Error(
        "Set PLAYVERSE_PAGES_HOST to the production project.pages.dev hostname.",
      );
    base = "https://" + host;
  }
  const id = managed || guest ? "" : env.ADSENSE_PUBLISHER_ID?.trim();
  if (!id) return { base, meta: "", seller: "" };
  if (!/^pub-\d{16}$/.test(id))
    throw Error("ADSENSE_PUBLISHER_ID must be pub- followed by 16 digits.");
  return {
    base,
    meta: `<meta name="google-adsense-account" content="ca-${id}">`,
    seller: `google.com, ${id}, DIRECT, f08c47fec0942fa0\n`,
  };
}
