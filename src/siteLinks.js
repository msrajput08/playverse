// Shared by the pre-rendered directory, the running game and the reading pages.
export const sections = {
  "/learn/": "Learn chess",
  "/about/": "About",
  "/contact/": "Contact",
  "/fair-play/": "Fair play",
  "/privacy/": "Privacy policy",
  "/cookies/": "Cookies",
  "/terms/": "Terms of use",
};

export function siteLinks(current = "") {
  return `<div class="site-links" lang="en" dir="ltr" role="navigation" aria-label="Playverse information">${Object.entries(
    sections,
  )
    .map(
      ([path, label]) =>
        `<a href="${path}"${current === path ? ' aria-current="page"' : ""}>${label}</a>`,
    )
    .join("")}</div>`;
}
