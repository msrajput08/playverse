import { Chess } from "chess.js";
import { dice } from "../src/tools.js";
import { writeFileSync } from "node:fs";
const r = dice(4205),
  puzzles = new Set();
for (let k = 0; k < 1000 && puzzles.size < 256; k++) {
  const g = new Chess();
  for (let i = 0; i < 86; i++) {
    let moves = g.moves();
    if (!moves.length) break;
    if (moves.some((m) => m.endsWith("#"))) {
      if (!g.inCheck() && moves.filter((m) => m.endsWith("#")).length === 1)
        puzzles.add(g.fen());
      break;
    }
    if (i > 12 && r(2)) {
      let selected = moves.filter((m) => m.includes("x") || m.endsWith("+"));
      if (selected.length) moves = selected;
    }
    g.move(moves[r(moves.length)]);
  }
  if (k % 10 === 0)
    writeFileSync("src/puzzles.json", JSON.stringify([...puzzles]));
}
writeFileSync("src/puzzles.json", JSON.stringify([...puzzles], null, 2));
console.log(puzzles.size);
