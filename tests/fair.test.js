import { test } from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { screen, assess } from "../worker/fair.js";
test("exclude book positions, skip forced check replies and preserve move state", () => {
  const g = new Chess();
  assert.equal(screen(g, "d2d4", 1, 500), null);
  for (const move of "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O".split(
    " ",
  ))
    g.move(move);
  const before = g.fen(),
    record = g.history();
  const sample = screen(g, "h2h3", 16, 4100);
  assert.equal(sample.ms, 4100);
  assert.ok(sample.rank > 0 && sample.rank <= sample.choices);
  assert.equal(g.fen(), before);
  assert.deepEqual(g.history(), record);
  assert.equal(
    screen(new Chess("4k3/8/8/8/8/8/8/4R2K b - - 0 22"), "e8d8", 43, 1300),
    null,
  );
});
test("review needs enough independent decisions, high agreement and regular timing", () => {
  const list = Array.from({ length: 15 }, (_, i) => ({
    ms: 4010 + i * 20,
    rank: 1,
    loss: 0,
    gap: 55,
  }));
  assert.ok(assess(list).flag);
  assert.ok(!assess(list.slice(0, 7)).flag);
  assert.ok(!assess(list.map((m, i) => ({ ...m, ms: 1000 + i * 710 }))).flag);
  assert.ok(!assess(list.map((m) => ({ ...m, gap: 1 }))).flag);
  assert.ok(!assess(list.map((m) => ({ ...m, rank: 2, loss: 70 }))).flag);
});
