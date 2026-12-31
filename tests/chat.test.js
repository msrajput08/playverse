import { test } from "node:test";
import assert from "node:assert/strict";
import { newestChat } from "../src/chatState.js";

test("out-of-order chat polls cannot discard a send or revive evicted messages", () => {
  const messages = Array.from({ length: 41 }, (_, id) => ({
    id,
    time: Math.floor(id / 3),
  }));
  const early = messages.slice(0, 20);
  const current = messages.slice(1, 21);
  const later = messages.slice(21);
  assert.equal(newestChat(early, current), current);
  assert.equal(newestChat(current, early), current);
  assert.equal(newestChat(current, undefined), current);
  assert.equal(newestChat(current, later), later);
  assert.equal(newestChat(later, current), later);
});
