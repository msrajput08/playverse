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
import { generate, force } from "../src/generate.js";
test("generated games have legal, deterministic solutions", () => {
  for (const two of [true, false]) {
    const found = new Set();
    for (const i of [1, 2, 3, 4]) {
      const fen = generate(i, two);
      if (!fen) continue;
      const g = new Chess(fen);
      assert.equal(
        g.moves().filter((m) => m.endsWith("#")).length,
        Number(!two),
      );
      if (two)
        assert.equal(
          g.moves().filter((m) => m.endsWith("+") && force(g, m)).length,
          1,
        );
      found.add(fen);
    }
    assert.ok(found.size >= 3);
  }
  assert.equal(generate(7, false), generate(7, false));
});
import { puzzleId, unseen } from "../src/trainer.js";
test("practice excludes solved positions, mirrors and counter changes", () => {
  const taken = new Set();
  for (const fen of [...one, ...two]) {
    const id = puzzleId(fen);
    taken.add(id);
    assert.equal(puzzleId(transform(fen, true, true)), id);
    assert.equal(
      unseen(
        [
          fen,
          transform(fen, false, true),
          fen.split(" ").slice(0, 4).join(" ") + " 0 1",
        ],
        taken,
      ),
      null,
    );
  }
  assert.equal(unseen(one, taken), null);
  assert.ok(unseen([generate(17, false)], taken));
});
