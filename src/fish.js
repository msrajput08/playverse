// One dedicated engine per session. Queue the next request until "bestmove"
// acknowledges stop, so a late hint cannot become a move in a later game.
let worker,
  ready = false,
  active,
  next;
function pump() {
  if (!ready || active || !next) return;
  active = next;
  next = null;
  worker.postMessage("setoption name Skill Level value " + active.skill);
  worker.postMessage("position fen " + active.fen);
  worker.postMessage("go movetime " + active.ms);
}
function reset() {
  const previous = active,
    pending = next;
  worker?.terminate();
  worker = null;
  ready = false;
  active = null;
  next = null;
  for (const job of [previous, pending]) if (job && !job.stale) job.reply(null);
}
export function search(fen, skill, ms, reply) {
  const job = { fen, skill, ms, reply };
  next = job;
  warmEngine();
  pump();
  const timer = setTimeout(() => {
    if (active === job || next === job) reset();
  }, 18000);
  return () => {
    clearTimeout(timer);
    job.stale = true;
    if (next === job) next = null;
    if (active === job) worker?.postMessage("stop");
  };
}
export function warmEngine() {
  if (worker) return;
  try {
    worker = new Worker(import.meta.env.BASE_URL + "engine/fish.js");
    worker.onerror = reset;
    worker.onmessage = ({ data }) => {
      if (data === "uciok") {
        ready = true;
        pump();
      }
      if (active && String(data).startsWith("info ")) {
        const match = String(data).match(/ score (cp|mate) (-?\d+)/);
        if (match)
          active.score =
            match[1] === "cp"
              ? Number(match[2])
              : Math.sign(+match[2]) * (10000 - Math.abs(+match[2]));
      }
      if (String(data).startsWith("bestmove ")) {
        const done = active;
        active = null;
        if (done && !done.stale) done.reply(data.split(" ")[1], done.score);
        pump();
      }
    };
    worker.postMessage("uci");
  } catch {
    reset();
  }
}
