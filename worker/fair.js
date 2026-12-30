// A bounded tactical screen for rated moves. Only server positions and
// server clocks are considered. A flag queues review, never forfeits a game.
// The legal-move adapter uses the 0x88 board of chess.js 1.4, pinned in npm.
const value = { p: 100, n: 320, b: 330, r: 500, q: 940, k: 0 };
const sq = (n) => "abcdefgh"[n & 7] + (8 - (n >> 4));
const lan = (m) => sq(m.from) + sq(m.to) + (m.promotion || "");
function weight(m) {
  const central = (n) => 7 - Math.abs((n & 7) - 3.5) - Math.abs((n >> 4) - 3.5);
  const center =
    (central(m.to) - central(m.from)) *
    { p: 3, n: 11, b: 5, q: 2, r: 1, k: -2 }[m.piece];
  return (
    (value[m.captured] || 0) +
    (m.promotion ? value[m.promotion] - 100 : 0) +
    center +
    (m.flags & 96 ? 32 : 0)
  );
}
// Discount immediate captures by the best legal recapture.
function score(g, m) {
  g._makeMove(m);
  try {
    const moves = g._moves();
    if (!moves.length) return g.inCheck() ? 10000 : 0;
    let risk = 0;
    for (const reply of moves) {
      let r = weight(reply);
      if (r > risk && reply.captured) {
        g._makeMove(reply);
        try {
          if (g.isAttacked(sq(reply.to), m.color) && reply.piece !== "k")
            r -= value[reply.promotion || reply.piece];
        } finally {
          g._undoMove();
        }
      }
      risk = Math.max(risk, r);
    }
    return weight(m) - risk;
  } finally {
    g._undoMove();
  }
}
export function screen(g, played, ply, ms) {
  if (ply < 12 || g.inCheck()) return null;
  const choices = g._moves();
  if (choices.length < 8 || choices.length > 65) return null;
  const options = choices
    .map((m) => [lan(m), score(g, m)])
    .sort((a, b) => b[1] - a[1]);
  const rank = options.findIndex((m) => m[0] === played);
  if (rank < 0) return null;
  const gap = options[0][1] - options[1][1];
  return {
    ply,
    ms,
    rank: rank + 1,
    gap,
    loss: options[0][1] - options[rank][1],
    choices: choices.length,
  };
}
const median = (values) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] || 0;
export function assess(samples) {
  const meaningful = samples.filter((s) => s && s.gap >= 14 && s.loss < 9000);
  const n = meaningful.length,
    hits = meaningful.filter((s) => s.rank === 1).length;
  const typical = median(meaningful.map((s) => s.ms));
  const deviation = median(meaningful.map((s) => Math.abs(s.ms - typical)));
  const meanLoss =
    meaningful.reduce((sum, s) => sum + Math.min(400, s.loss), 0) / (n || 1);
  const consistent = typical >= 1400 && deviation / typical < 0.18;
  const flag = n >= 12 && hits / n >= 0.9 && meanLoss < 12 && consistent;
  return { n, hits, typical, deviation, meanLoss: Math.round(meanLoss), flag };
}
