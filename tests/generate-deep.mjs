import { Chess } from "chess.js";
import { dice } from "../src/tools.js";
import { writeFileSync } from "node:fs";
const r = dice(571),
  puzzles = new Set();
for (let k = 0; k < 1800 && puzzles.size < 120; k++) {
  const g = new Chess();
  for (let i = 0; i < 80; i++) {
    let moves = g.moves();
    if (!moves.length || moves.some((m) => m.endsWith("#"))) break;
    if (
      i > 12 &&
      moves
        .filter((m) => m.endsWith("+"))
        .some((m) => {
          g.move(m);
          const replies = g.moves();
          const forced =
            replies.length > 0 &&
            replies.length <= 6 &&
            replies.every((x) => {
              g.move(x);
              let win = g.moves().some((y) => y.endsWith("#"));
              g.undo();
              return win;
            });
          g.undo();
          return forced;
        })
    ) {
      puzzles.add(g.fen());
      writeFileSync("src/deep.json", JSON.stringify([...puzzles], null, 2));
      break;
    }
    if (i > 12 && r(2)) {
      const over = moves.filter((m) => m.includes("x"));
      if (over.length) moves = over;
    }
    g.move(moves[r(moves.length)]);
  }
}
console.log(puzzles.size);
