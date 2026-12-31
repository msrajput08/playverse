// Start immediately, then let long moves take a little longer to travel.
// The rook travels with the king during castling, including after a king drag.
export function paths(move, dragged = false) {
  if (!move?.from || !move.to) return [];
  const { from, to } = move;
  const distance = Math.hypot(
    from.charCodeAt(0) - to.charCodeAt(0),
    Number(from[1]) - Number(to[1]),
  );
  const duration = Math.round(136 + Math.min(72, distance * 13));
  const list = dragged ? [] : [{ from, to, duration }];
  if (
    move.piece === "k" &&
    from[0] === "e" &&
    distance === 2 &&
    from[1] === to[1]
  ) {
    const short = to[0] === "g";
    list.push({
      from: (short ? "h" : "a") + to[1],
      to: (short ? "f" : "d") + to[1],
      duration,
    });
  }
  return list;
}
