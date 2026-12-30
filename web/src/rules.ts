import { Chess } from "chess.js";
import { rng, shuffle } from "./catalog.ts";
export type Match = {
  cells: number[];
  turn: number;
  result: number;
  hands: number[][];
  pile: number[];
  chess?: Chess;
};
export function initial(id: string, seed: number): Match {
  let cells = Array(
    ({ xo: 9, four: 42, discs: 64, nim: 17 } as Record<string, number>)[id] ||
      0,
  ).fill(0);
  if (id === "discs") {
    cells[27] = cells[36] = 2;
    cells[28] = cells[35] = 1;
  }
  let deck = shuffle(
    Array.from({ length: 56 }, (_, i) => i % 28),
    rng(seed),
  );
  if (id === "chroma") cells = [deck.pop()!];
  return {
    cells,
    turn: 0,
    result: -1,
    hands: [deck.splice(0, 6), deck.splice(0, 6)],
    pile: deck,
    chess: id === "chess" ? new Chess() : undefined,
  };
}
function scan(
  c: number[],
  i: number,
  n: number,
  dx: number,
  dy: number,
  p: number,
) {
  let a: number[] = [],
    x = (i % n) + dx,
    y = Math.floor(i / n) + dy;
  while (x >= 0 && x < n && y >= 0 && y < c.length / n && c[y * n + x] === p) {
    a.push(y * n + x);
    x += dx;
    y += dy;
  }
  return { a, end: x >= 0 && x < n ? c[y * n + x] : undefined };
}
const axes = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];
function flips(s: Match, i: number) {
  return axes.flatMap(([x, y]) =>
    [1, -1].flatMap((d) => {
      let { a, end } = scan(s.cells, i, 8, d * x, d * y, 2 - s.turn);
      return end === s.turn + 1 ? a : [];
    }),
  );
}
export const sq = (i: number) => "abcdefgh"[i % 8] + (8 - Math.floor(i / 8));
export const index = (s: string) =>
  (8 - Number(s[1])) * 8 + "abcdefgh".indexOf(s[0]);
export function legal(s: Match, id: string): number[] {
  if (s.result !== -1) return [];
  if (s.chess)
    return s.chess
      .moves({ verbose: true })
      .map(
        (m) =>
          index(m.from) * 64 +
          index(m.to) +
          4096 * Math.max(0, "qrbn".indexOf(m.promotion || "q")),
      );
  if (id === "nim") return [1, 2, 3].filter((i) => i <= s.cells.length);
  if (id === "chroma") {
    const top = s.cells.at(-1)!;
    const a = s.hands[s.turn].flatMap((v, i) =>
      v % 7 === top % 7 || Math.floor(v / 7) === Math.floor(top / 7) ? [i] : [],
    );
    return a.length ? a : [99];
  }
  return s.cells.flatMap((v, i) =>
    v || (id === "four" && i > 6) || (id === "discs" && !flips(s, i).length)
      ? []
      : [i],
  );
}
// Apply only after checking legal actions. Chess keeps its complete move history.
export function advance(s: Match, id: string, i: number) {
  const p = s.turn,
    c = s.cells;
  if (s.chess) {
    s.chess.move({
      from: sq(Math.floor((i % 4096) / 64)),
      to: sq(i % 64),
      promotion: "qrbn"[Math.floor(i / 4096)],
    });
    if (s.chess.isGameOver()) s.result = s.chess.isCheckmate() ? p : 2;
  } else if (id === "nim") {
    c.splice(0, i);
    if (!c.length) s.result = p;
  } else if (id === "chroma") {
    if (i === 99) {
      if (!s.pile.length) s.pile = c.splice(0, c.length - 1);
      if (s.pile.length) s.hands[p].push(s.pile.pop()!);
      else if (legal({ ...s, turn: 1 - p }, id)[0] === 99) s.result = 2;
    } else {
      const card = s.hands[p].splice(i, 1)[0];
      c.push(card);
      if (!s.hands[p].length) s.result = p;
      if (card % 7 === 6) return;
    }
  } else if (id === "discs") {
    for (let j of flips(s, i)) c[j] = p + 1;
    c[i] = p + 1;
    s.turn = 1 - p;
    if (!legal(s, id).length) {
      s.turn = p;
      if (!legal(s, id).length) {
        const diff = c.reduce(
          (a, b) => a + (b === 1 ? 1 : b === 2 ? -1 : 0),
          0,
        );
        s.result = diff > 0 ? 0 : diff < 0 ? 1 : 2;
      }
    }
    return;
  } else {
    const n = id === "four" ? 7 : 3;
    if (n === 7) while (c[i + 7] === 0) i += 7;
    c[i] = p + 1;
    if (
      axes.some(
        ([x, y]) =>
          scan(c, i, n, x, y, p + 1).a.length +
            scan(c, i, n, -x, -y, p + 1).a.length >=
          (n === 7 ? 3 : 2),
      )
    )
      s.result = p;
    else if (!c.includes(0)) s.result = 2;
  }
  s.turn = 1 - p;
}
export function bot(s: Match, id: string) {
  const a = legal(s, id);
  if (id === "nim") return s.cells.length % 4 || 1;
  if (id === "discs")
    return a.sort((x, y) => flips(s, y).length - flips(s, x).length)[0];
  if (s.chess) {
    const value: Record<string, number> = {
      p: 1,
      n: 3,
      b: 3,
      r: 5,
      q: 9,
      k: 0,
    };
    const moves = s.chess.moves({ verbose: true });
    return a
      .map((move, i) => ({
        move,
        score:
          (moves[i].san.includes("#") ? 100 : 0) +
          (value[moves[i].captured || ""] || 0) +
          (moves[i].promotion === "q" ? 9 : 0) +
          Math.random(),
      }))
      .sort((x, y) => y.score - x.score)[0].move;
  }
  if (id === "xo" || id === "four")
    for (let p of [s.turn, 1 - s.turn])
      for (let m of a) {
        const next = { ...s, cells: s.cells.slice(), turn: p };
        advance(next, id, m);
        if (next.result === p) return m;
      }
  return a[Math.floor(Math.random() * a.length)];
}
