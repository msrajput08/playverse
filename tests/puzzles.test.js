import { test } from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { ladder, puzzles, transform } from "../src/trainer.js";
import one from "../src/puzzles.json" with { type: "json" };
import two from "../src/deep.json" with { type: "json" };
test("unique seeded daily draws and forced mate positions", () => {
  assert.equal(new Set(one).size, one.length);
  assert.equal(new Set(puzzles(20260101)).size, 5);
  assert.deepEqual(puzzles(20), puzzles(20));
  for (const fen of one)
    for (const x of [true, false])
      for (const y of [true, false]) {
        const g = new Chess(transform(fen, x, y));
        assert.equal(g.moves().filter((m) => m.endsWith("#")).length, 1);
      }
  for (let n = 1; n < 3000; n += 11)
    assert.equal(
      new Chess(ladder(n)).moves().filter((m) => m.endsWith("#")).length,
      1,
    );
});
test("every advanced puzzle has a forcing check against all replies", () => {
  for (const fen of two) {
    const g = new Chess(fen);
    assert.ok(!g.moves().some((v) => v.endsWith("#")));
    assert.ok(
      g
        .moves()
        .filter((v) => v.endsWith("+"))
        .some((m) => {
          g.move(m);
          const replies = g.moves();
          const forced =
            replies.length &&
            replies.every((x) => {
              g.move(x);
              const win = g.moves().some((y) => y.endsWith("#"));
              g.undo();
              return win;
            });
          g.undo();
          return forced;
        }),
      fen,
    );
  }
});
