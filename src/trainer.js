import { mix, dice } from "./tools.js";
import originals from "./puzzles.json" with { type: "json" };
// Mirror files only without castling rights, or invert ranks and swap colors.
// The fallback deck is also used when a worker cannot start.
export function transform(fen, x, y) {
  const parts = fen.split(" "),
    ranks = parts[0].split("/");
  if (x && parts[2] === "-") {
    for (let i = 0; i < 8; i++) ranks[i] = [...ranks[i]].reverse().join("");
    if (parts[3] !== "-")
      parts[3] = "hgfedcba"["abcdefgh".indexOf(parts[3][0])] + parts[3][1];
  }
  if (y) {
    ranks.reverse();
    const swap = (s) =>
      s.replace(/[a-zA-Z]/g, (l) =>
        l === l.toUpperCase() ? l.toLowerCase() : l.toUpperCase(),
      );
    ranks.forEach((s, i) => (ranks[i] = swap(s)));
    parts[1] = parts[1] === "w" ? "b" : "w";
    parts[2] =
      [..."KQkq"].filter((c) => swap(parts[2]).includes(c)).join("") || "-";
    if (parts[3] !== "-") parts[3] = parts[3][0] + (9 - Number(parts[3][1]));
  }
  parts[0] = ranks.join("/");
  return parts.join(" ");
}
export function puzzles(seed) {
  return mix(originals, dice(seed)).slice(0, 5);
}
export function ladder(level) {
  const n = originals.length,
    cycle = Math.floor((level - 1) / n);
  const r = dice(cycle * 9359 + level),
    base = mix(originals, dice(cycle * 513 + 17))[(level - 1) % n];
  const start = transform(base, !!r(2), !!r(2));
  return start;
}

// Collapse mirrored boards, colour-swapped ranks and move-counter changes.
// These two short checksums are solely for compact deck bookkeeping.
export function puzzleId(fen) {
  const key = [false, true]
    .flatMap((x) =>
      [false, true].map((y) =>
        transform(fen, x, y).split(" ").slice(0, 2).join(" "),
      ),
    )
    .sort()[0];
  let a = 1,
    b = 0;
  for (const c of key) {
    a = Math.imul(a, 31) + c.charCodeAt(0);
    b = Math.imul(b, 131) + c.charCodeAt(0);
  }
  return [a, b].map((v) => (v >>> 0).toString(16).padStart(8, "0")).join("");
}
export function unseen(candidates, history) {
  return candidates.find((fen) => fen && !history.has(puzzleId(fen))) || null;
}
