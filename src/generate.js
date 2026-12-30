import { Chess } from "chess.js";
import { dice } from "./tools.js";

// Build positions by playing legal moves, never by adding pieces to a board.
// Keep only puzzles with exactly one winning first move for the requested task.
export function force(game, m) {
  const first = game.move(m);
  if (!first.san.endsWith("+")) {
    game.undo();
    return null;
  }
  let reply = null,
    fewest = Infinity;
  for (const candidate of game.moves()) {
    game.move(candidate);
    const wins = game.moves().filter((m) => m.endsWith("#")).length;
    game.undo();
    if (!wins) {
      game.undo();
      return null;
    }
    if (wins < fewest) {
      reply = candidate;
      fewest = wins;
    }
  }
  game.undo();
  return reply;
}

export function generate(level, two) {
  const roll = dice(Math.imul(level, 0x9e3779b1) ^ (two ? 0x176a3 : 0x6ba7d));
  for (let game = 0; game < (two ? 36 : 18); game++) {
    const g = new Chess();
    for (let i = 0; i < 86; i++) {
      let moves = g.moves();
      if (!moves.length || g.isDraw()) break;
      const mates = moves.filter((v) => v.endsWith("#"));
      if (mates.length) {
        if (!two && i >= 10 && mates.length === 1 && !g.inCheck())
          return g.fen();
        break;
      }
      if (
        two &&
        i >= 12 &&
        !g.inCheck() &&
        moves.filter((v) => v.endsWith("+") && force(g, v)).length === 1
      )
        return g.fen();
      if (i >= 10 && roll(3)) {
        const attacking = moves.filter(
          (v) => v.includes("x") || v.endsWith("+"),
        );
        if (attacking.length) moves = attacking;
      }
      g.move(moves[roll(moves.length)]);
    }
  }
  return null;
}
