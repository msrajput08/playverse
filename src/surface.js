import { codes, pathFor, route } from "./catalog";
export const portal = import.meta.env.PORTAL || "";
export const widget = !portal && /^\/embed\/?$/.test(location.pathname);
export const standalone = !!portal || widget;
export const themes = ["grove", "fjord", "walnut", "orchid", "onyx", "sand"];
export const modes = {
  computer: 4,
  local: 9,
  daily: 8,
  ladder: 5,
  deep: 7,
  challenge: 11,
  studio: 2,
  beginner: 10,
};
const query = new URLSearchParams(location.search);
const mode = query.get("mode");
const language = query.get("lang") || window.pvPlatform?.language;
export const view = standalone
  ? {
      lang: codes.includes(language) ? language : "en",
      index: Object.hasOwn(modes, mode) ? modes[mode] : 0,
    }
  : route(location.pathname);
export const skin = themes.indexOf(query.get("theme"));
export function link(lang, i = 0) {
  if (!standalone) return pathFor(lang, i);
  const params = new URLSearchParams(location.search);
  params.set("lang", lang);
  params.set("mode", Object.keys(modes).find((k) => modes[k] === i) || "home");
  return (portal ? "./index.html" : "/embed/") + "?" + params;
}
export function connectWidget(apply) {
  if (!widget || window.parent === window) return;
  const target = query.get("parent");
  try {
    if (
      !target ||
      new URL(target).origin !== target ||
      !target.startsWith("https://") ||
      new URL(document.referrer).origin !== target
    )
      return;
  } catch {
    return;
  }
  const post = (type, extra = {}) =>
    parent.postMessage({ type: "playverse:" + type, ...extra }, target);
  let height = 0;
  const resize = new ResizeObserver(() => {
    const next = document.getElementById("root").offsetHeight;
    if (next > 0 && height !== next) {
      height = next;
      post("resize", { height });
    }
  });
  resize.observe(document.getElementById("root"));
  function receive(e) {
    if (
      e.source !== parent ||
      e.origin !== target ||
      e.data?.type !== "playverse:theme"
    )
      return;
    const theme = themes.indexOf(e.data.theme);
    if (theme !== -1) apply(theme);
  }
  addEventListener("message", receive);
  post("ready");
  return () => {
    resize.disconnect();
    removeEventListener("message", receive);
  };
}
