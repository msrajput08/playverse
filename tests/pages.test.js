import test from "node:test";
import assert from "node:assert/strict";
import { entry, codes, slugs, route, guide } from "../src/catalog.js";
import {
  encode,
  decode,
  raceBoards,
  compare,
  nextStreak,
} from "../src/race.js";
import { Chess } from "chess.js";
test("every translated route is reachable and has its own description", () => {
  const paths = new Set();
  for (const lang of codes) {
    const descriptions = new Set();
    slugs.forEach((slug, i) => {
      const e = entry(lang, i);
      paths.add(e.path);
      descriptions.add(e.description);
      assert.deepEqual(route(e.path), { lang, index: i, slug });
      assert.ok(guide(lang, i).includes("<h1>" + e.name + "</h1>"));
    });
    assert.equal(descriptions.size, 12);
  }
  assert.equal(paths.size, 96);
});
test("a shared challenge recreates all five mates in order", () => {
  const result = { seed: 232410, score: 4, ms: 38570 };
  const target = decode(encode(result));
  assert.deepEqual(target, result);
  const boards = raceBoards(target.seed);
  assert.deepEqual(boards, raceBoards(result.seed));
  assert.equal(new Set(boards).size, 5);
  for (const fen of boards)
    assert.equal(
      new Chess(fen).moves().filter((m) => m.endsWith("#")).length,
      1,
    );
  for (const bad of [
    "#v1-0-1-1",
    "#v1-1-6-2",
    "#v1-1-1-0",
    "#v1-zzzzzzz-0-1",
    "#v1-1-2-3x!",
  ])
    assert.equal(decode(bad), null);
  assert.equal(compare({ ...result, score: 5, ms: 99999 }, target), 1);
  assert.equal(compare({ ...result, ms: 38580 }, target), -1);
  assert.equal(compare(result, target), 0);
});
test("only consecutive UTC days advance a streak", () => {
  let streak = nextStreak(null, "2026-12-31");
  assert.equal(nextStreak(streak, streak.date).n, 1);
  assert.equal(nextStreak(streak, "2027-01-01").n, 2);
  assert.equal(nextStreak(streak, "2027-01-02").n, 1);
});
