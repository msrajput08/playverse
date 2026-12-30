import { rng, shuffle } from "./catalog.ts";
export function neighbors(i: number, n: number) {
  return [i - n, i + n, i % n ? i - 1 : -1, (i + 1) % n ? i + 1 : -1].filter(
    (j) => j >= 0 && j < n * n,
  );
}
export function toggle(c: number[], i: number) {
  for (let j of [i, ...neighbors(i, 5)]) c[j] ^= 1;
  return c;
}
export function generate(id: string, seed: number) {
  const r = rng(seed),
    range = (n: number) => Array.from({ length: n }, (_, i) => i);
  if (id === "maze") {
    const c = Array(121).fill(1);
    function carve(i: number) {
      c[i] = 0;
      for (const j of shuffle(neighbors(i, 11), r)) {
        const k = j * 2 - i;
        if (neighbors(j, 11).includes(k) && c[k]) {
          c[j] = 0;
          carve(k);
        }
      }
    }
    carve(0);
    return c;
  }
  if (id === "slides") {
    const c = range(16).map((i) => (i + 1) % 16);
    for (let k = 0; k < 190; k++) {
      const i = c.indexOf(0),
        a = neighbors(i, 4),
        j = a[r(a.length)];
      c[i] = c[j];
      c[j] = 0;
    }
    if (c.every((v, i) => v === (i + 1) % 16)) [c[14], c[15]] = [0, 15];
    return c;
  }
  if (id === "lights") {
    const c = Array(25).fill(0);
    for (let i = 0; i < 13; i++) toggle(c, r(25));
    return c;
  }
  if (id === "pairs") return shuffle(range(8).concat(range(8)), r);
  if (id === "sum")
    return shuffle([2, 4, 6, 8], r)
      .slice(0, 1)
      .map(
        (i) =>
          (
            ({
              2: [2, 7, 6, 9, 5, 1, 4, 3, 8],
              4: [4, 3, 8, 9, 5, 1, 2, 7, 6],
              6: [6, 1, 8, 7, 5, 3, 2, 9, 4],
              8: [8, 3, 4, 1, 5, 9, 6, 7, 2],
            }) as Record<number, number[]>
          )[i],
      )[0];
  if (id === "sudoku") {
    const digits = shuffle(range(9), r);
    return range(81).map(
      (i) =>
        1 + digits[((i % 9) + Math.floor(i / 9) * 3 + Math.floor(i / 27)) % 9],
    );
  }
  return range(id === "bubbles" ? 36 : 225).map(() => 0);
}
// Remove a clue only when a single candidate remains, ensuring a unique solution.
export function clues(id: string, c: number[], seed: number) {
  const r = rng(seed + 1),
    a = c.slice();
  if (id === "sum") {
    for (let i of [1, 3, 4, 5, 7]) a[i] = 0;
  }
  if (id === "sudoku")
    for (let i of shuffle(
      a.map((_, j) => j),
      r,
    )) {
      let peers = new Set(
        a.filter(
          (_, j) =>
            j !== i &&
            (j % 9 === i % 9 ||
              Math.floor(j / 9) === Math.floor(i / 9) ||
              (Math.floor(j / 27) === Math.floor(i / 27) &&
                Math.floor((j % 9) / 3) === Math.floor((i % 9) / 3))),
        ),
      );
      peers.delete(0);
      if (peers.size === 8) a[i] = 0;
    }
  return a;
}
