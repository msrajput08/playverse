// Operator-only. No network, active games, identity headers, or rating writes.
import { readFileSync, readdirSync } from "node:fs";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { Chess } from "chess.js";
const rows = JSON.parse(readFileSync(process.argv[2], "utf8"));
const depth = Number(process.argv[3] || 12);
if (!Array.isArray(rows) || !Number.isInteger(depth) || depth < 6 || depth > 20)
  throw Error("Expected array of completed matches and depth 6–20");
const folder = "node_modules/stockfish/src/";
const file = readdirSync(folder).find((s) => /lite-single.*\.js$/.test(s));
const engine = spawn(process.execPath, [folder + file], {
  stdio: ["pipe", "pipe", "inherit"],
});
const lines = createInterface({ input: engine.stdout })[Symbol.asyncIterator]();
const send = (cmd) => engine.stdin.write(cmd + "\n");
async function until(prefix, onLine = () => {}) {
  const timeout = setTimeout(() => engine.kill(), 90000);
  try {
    while (true) {
      const { value, done } = await lines.next();
      if (done) throw Error("Stockfish exited before " + prefix);
      if (value.startsWith(prefix)) return value;
      onLine(value);
    }
  } finally {
    clearTimeout(timeout);
  }
}
async function analyze(fen, move) {
  const pv = new Map();
  send("position fen " + fen);
  send("go depth " + depth + (move ? " searchmoves " + move : ""));
  await until("bestmove", (line) => {
    const m = line.match(/multipv (\d+) score (cp|mate) (-?\d+) .*?pv (\w+)/);
    if (!m) return;
    const [, n, unit, num, lan] = m;
    pv.set(+n, {
      lan,
      score: unit === "cp" ? +num : Math.sign(+num) * (10000 - Math.abs(+num)),
    });
  });
  if (!pv.has(1)) throw Error("Missing engine score");
  return [...pv.values()];
}
const stats = new Map(),
  games = new Set();
try {
  send("uci");
  await until("uciok");
  send("setoption name MultiPV value 3");
  send("isready");
  await until("readyok");
  for (const row of rows) {
    if (!row.result || !row.rated || !row.id || games.has(row.id)) continue;
    games.add(row.id);
    send("ucinewgame");
    const g = new Chess();
    const samples = new Map(
      JSON.parse(row.samples || "[]")
        .filter(Boolean)
        .map((v) => [v.ply, v.ms]),
    );
    for (const [ply, move] of JSON.parse(row.moves).entries()) {
      const fen = g.fen(),
        eligible = ply >= 12 && !g.inCheck() && g.moves().length >= 8;
      const { lan } = g.move(move);
      if (!eligible) continue;
      const pv = await analyze(fen);
      if (
        pv.length < 3 ||
        Math.abs(pv[0].score) > 700 ||
        pv[0].score - pv[1].score < 20
      )
        continue;
      const key = JSON.stringify([row.mode, ply % 2 ? row.black : row.white]);
      if (!stats.has(key))
        stats.set(key, {
          games: new Set(),
          hits: 0,
          top3: 0,
          loss: 0,
          count: 0,
          ms: [],
        });
      const s = stats.get(key);
      const played = pv.find((v) => v.lan === lan);
      const score = played || (await analyze(fen, lan))[0];
      if (score.lan !== lan)
        throw Error("Engine failed to evaluate played move");
      s.games.add(row.id);
      s.count++;
      s.hits += Number(pv[0].lan === lan);
      s.top3 += Number(!!played);
      s.loss += Math.max(0, pv[0].score - score.score);
      if (samples.has(ply)) s.ms.push(samples.get(ply));
    }
  }
  const median = (v) =>
    v.sort((a, b) => a - b)[Math.floor(v.length / 2)] ?? null;
  for (const [key, s] of stats) {
    const [mode, player] = JSON.parse(key);
    const time = median(s.ms),
      mad = median(s.ms.map((v) => Math.abs(v - time)));
    const rate = s.hits / s.count,
      acpl = s.loss / s.count;
    const review =
      s.games.size >= 3 &&
      s.count >= 30 &&
      rate >= 0.9 &&
      acpl < 12 &&
      s.ms.length >= 24 &&
      time >= 1400 &&
      mad / time < 0.2;
    console.log(
      JSON.stringify({
        player,
        mode,
        depth,
        games: s.games.size,
        positions: s.count,
        top1: s.hits,
        top3: s.top3,
        meanCentipawnLoss: +acpl.toFixed(2),
        medianMs: time,
        madMs: mad,
        review,
      }),
    );
  }
} finally {
  engine.kill();
}
