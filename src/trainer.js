import { Chess } from "chess.js";
import { mix, dice } from "./tools.js";
import originals from "./puzzles.json" with { type: "json" };
// Mirror files only without castling rights, or invert ranks and swap colors.
// Each variation is checked before use, including any extra material.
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
  if (!cycle) return start;
  let pos = new Chess(start);
  const side = pos.turn();
  // Vary quiet supporting squares while keeping exactly one mate in one.
  for (let i = 0; i < Math.min(4, cycle); i++) {
    const sq = "abcdefgh"[r(8)] + (2 + r(6));
    if (pos.get(sq)) continue;
    const copy = new Chess(pos.fen());
    copy.put({ type: r(3) ? "p" : "n", color: side === "b" ? "w" : "b" }, sq);
    if (
      !copy.inCheck() &&
      copy.moves().filter((m) => m.endsWith("#")).length === 1
    )
      pos = copy;
  }
  return pos.fen();
}
