import assert from "node:assert/strict";
import test from "node:test";
import { Chess } from "chess.js";
import { targets, resolvePremove } from "../src/premove.js";

function queue(g, from, to, promotion) {
  const side = g.turn() === "w" ? "b" : "w";
  const move = targets(g, from, side).find(
    (m) => m.to === to && m.promotion === promotion,
  );
  assert.ok(move);
  return { fen: g.fen(), side, move };
}

test("a premove applies only after the next opponent move, and only if legal", () => {
  const g = new Chess();
  const reply = queue(g, "c7", "c5");
  const miss = queue(g, "c7", "d6");
  assert.equal(targets(g, "e2", "b").length, 0);
  assert.equal(targets(g, "a8", "b").length, 0);
  const last = g.move("e4");
  assert.equal(resolvePremove(g, last, reply).san, "c5");
  assert.equal(resolvePremove(g, last, miss), undefined);
  g.move("e5");
  assert.equal(resolvePremove(g, g.move("Nc3"), reply), undefined);
});

test("premove handles check, promotion, en passant and castling", () => {
  const g = new Chess();
  g.move("e4");
  g.move("d5");
  g.move("exd5");
  g.move("Qxd5");
  g.move("Nc3");
  const inCheck = queue(g, "h2", "h4");
  assert.equal(resolvePremove(g, g.move("Qe5+"), inCheck), undefined);
  const p = new Chess("7k/P7/8/8/8/8/8/7K b - - 0 1");
  const under = queue(p, "a7", "a8", "n");
  assert.equal(resolvePremove(p, p.move("Kh7"), under).promotion, "n");
  const e = new Chess();
  for (const v of ["e4", "a6", "e5"]) e.move(v);
  const capture = queue(e, "e5", "d6");
  assert.ok(resolvePremove(e, e.move("d5"), capture).isEnPassant());
  const c = new Chess("4k3/8/8/8/8/8/8/4K2R b K - 0 1");
  const castle = queue(c, "e1", "g1");
  assert.equal(resolvePremove(c, c.move("Kd7"), castle).san, "O-O");
});
