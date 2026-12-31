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
  assert.ok(short >= 125 && short < long && long <= 210);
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

import { Chess } from "chess.js";
import { appendPgn } from "../src/motion.js";
test("incremental notation matches the chess library through captures, castling and a reload", () => {
  let g = new Chess(),
    pgn = "";
  for (const san of "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O d4 exd4 cxd4".split(
    " ",
  )) {
    const move = g.move(san);
    pgn = appendPgn(g, pgn, move);
    assert.equal(pgn, g.pgn());
    if (san === "O-O") {
      g = new Chess();
      g.loadPgn(pgn);
    }
  }
  g.undo();
  assert.equal(appendPgn(g, pgn), g.pgn());
  const fork = new Chess(g.fen());
  const move = fork.move("cxd4");
  assert.equal(appendPgn(fork, pgn, move), fork.pgn());
});
