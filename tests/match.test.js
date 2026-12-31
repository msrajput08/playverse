import test from "node:test";
import assert from "node:assert/strict";
import { paths } from "../src/motion.js";
import { clockDisplay, moveConfirmed } from "../src/match.js";

test("match receipts survive a quick reply and distinguish another tab's move", () => {
  const receipt = { id: "a", ply: 1, lan: "e7e5" };
  const game = { id: "a", moves: ["e2e4", "e7e5", "g1f3"] };
  assert.ok(moveConfirmed(receipt, game));
  assert.ok(!moveConfirmed(receipt, { ...game, id: "b" }));
  assert.ok(!moveConfirmed(receipt, { ...game, moves: ["e2e4", "c7c5"] }));
});
test("only running clocks below ten seconds show tenths and never go negative", () => {
  assert.equal(clockDisplay(10000, true).text, "0:10");
  assert.equal(clockDisplay(8831, true).text, "8.9");
  assert.equal(clockDisplay(63001, false).text, "1:04");
  assert.equal(clockDisplay(-230, true).text, "0.0");
});
test("piece travel scales with distance, respects drops and synchronizes both castles", () => {
  const short = paths({ from: "a3", to: "a4" })[0].duration;
  const long = paths({ from: "a1", to: "h8" })[0].duration;
  assert.ok(short >= 140 && short < long && long <= 210);
  assert.deepEqual(paths({ from: "a3", to: "a4" }, true), []);
  for (const [from, to, rook, land] of [
    ["e1", "g1", "h1", "f1"],
    ["e8", "c8", "a8", "d8"],
  ]) {
    const move = { piece: "k", from, to };
    const pathsForMove = paths(move);
    assert.deepEqual(pathsForMove[1], {
      from: rook,
      to: land,
      duration: pathsForMove[0].duration,
    });
    assert.deepEqual(paths(move, true), pathsForMove.slice(1));
  }
});
