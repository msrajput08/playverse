// Premove targets are geometric possibilities, not legal-move suggestions.
// Occupancy and checks can change during the opponent's turn.
export function targets(game, from, side) {
  const piece = game.get(from);
  if (!piece || piece.color !== side) return [];
  const moves = [];
  const file = from.charCodeAt(0);
  const rank = +from[1];
  const direction = side === "w" ? 1 : -1;
  const home = side === "w" ? 1 : 8;
  for (let f = 97; f <= 104; f++) {
    for (let r = 1; r <= 8; r++) {
      const to = String.fromCharCode(f) + r;
      if (to === from || game.get(to)?.color === side) continue;
      const x = Math.abs(f - file),
        y = Math.abs(r - rank);
      const straight = !x || !y,
        diagonal = x === y;
      const possible = {
        p:
          (x <= 1 && r - rank === direction) ||
          (!x && rank === home + direction && r - rank === 2 * direction),
        b: diagonal,
        r: straight,
        q: straight || diagonal,
        n: x * y === 2,
        k: Math.max(x, y) === 1 || (from === "e" + home && !y && x === 2),
      };
      if (!possible[piece.type]) continue;
      // A friendly blocker cannot move out of the way on this turn.
      if (piece.type !== "n" && Math.max(x, y) > 1) {
        const stepX = Math.sign(f - file),
          stepY = Math.sign(r - rank);
        let blocked = false;
        for (let i = 1; i < Math.max(x, y); i++) {
          const square =
            String.fromCharCode(file + i * stepX) + (rank + i * stepY);
          if (game.get(square)?.color === side) blocked = true;
        }
        if (blocked) continue;
      }
      if (piece.type === "p" && (r === 1 || r === 8)) {
        for (const promotion of "qrbn") moves.push({ from, to, promotion });
      } else moves.push({ from, to });
    }
  }
  return moves;
}

// Only the immediately following position may consume the queue. Always use
// the legal move from chess.js, including its exact promotion choice.
export function resolvePremove(game, last, queued) {
  if (
    !last ||
    last.before !== queued.fen ||
    last.after !== game.fen() ||
    game.turn() !== queued.side ||
    game.isGameOver()
  )
    return;
  const { from, to, promotion } = queued.move;
  return game
    .moves({ square: from, verbose: true })
    .find((m) => m.to === to && m.promotion === promotion);
}
