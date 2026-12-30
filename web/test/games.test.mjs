import test from "node:test";
import assert from "node:assert/strict";
import { generate, neighbors, clues } from "../src/puzzles.ts";
import { initial, advance, legal, index, bot } from "../src/rules.ts";
import { games } from "../src/catalog.ts";
test("unique routes", () =>
  assert.equal(games.length, new Set(games.map((g) => g.id)).size));
test("chess supports checkmate and prevents further play", () => {
  const s = initial("chess", 3);
  for (const m of ["f2f3", "e7e5", "g2g4", "d8h4"]) {
    const i = index(m.slice(0, 2)) * 64 + index(m.slice(2));
    assert.ok(legal(s, "chess").includes(i));
    advance(s, "chess", i);
  }
  assert.equal(s.result, 1);
  assert.deepEqual(legal(s, "chess"), []);
});
for (const [id, moves] of [
  ["four", [0, 1, 0, 1, 0, 1, 0]],
  ["xo", [0, 1, 4, 2, 8]],
])
  test(id + " win", () => {
    const s = initial(id, 5);
    for (const m of moves) advance(s, id, m);
    assert.equal(s.result, 0);
  });
for (const id of ["discs", "nim", "chroma"])
  test(id + " legal games resolve", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const s = initial(id, seed);
      for (let i = 0; i < 500 && s.result < 0; i++) {
        const m = bot(s, id);
        assert.ok(legal(s, id).includes(m));
        advance(s, id, m);
      }
      assert.ok(s.result >= 0);
    }
  });
test("generated mazes have a path, Sudoku boards solve by forced digits", () => {
  for (let seed = 0; seed < 200; seed++) {
    const maze = generate("maze", seed),
      seen = new Set([0]);
    for (const i of seen)
      for (const j of neighbors(i, 11)) if (!maze[j]) seen.add(j);
    assert.ok(seen.has(120));
    const answer = generate("sudoku", seed),
      a = clues("sudoku", answer, seed);
    assert.ok(a.includes(0));
    for (let pass = 0; pass < 81 && a.includes(0); pass++)
      a.forEach((v, i) => {
        if (v) return;
        const remaining = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(
          (d) =>
            !a.some(
              (x, j) =>
                x === d &&
                (i % 9 === j % 9 ||
                  Math.floor(i / 9) === Math.floor(j / 9) ||
                  (Math.floor(i / 27) === Math.floor(j / 27) &&
                    Math.floor((i % 9) / 3) === Math.floor((j % 9) / 3))),
            ),
        );
        if (remaining.length === 1) a[i] = remaining[0];
      });
    assert.deepEqual(a, answer);
  }
});
