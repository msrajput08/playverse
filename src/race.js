import { puzzles } from "./trainer.js";
// v1 keeps the first 253 puzzle entries in a fixed order. Scores are friendly,
// local comparisons, never sent to the rated-game system.
export const raceBoards = (seed) => puzzles(seed);
export const formatTime = (ms) => (ms / 1000).toFixed(2) + " s";
export function encode({ seed, score, ms }) {
  return "#v1-" + [seed, score, ms].map((v) => v.toString(36)).join("-");
}
export function decode(hash) {
  const parts = /^#v1-([0-9a-z]{1,7})-([0-5])-([0-9a-z]{1,6})$/.exec(hash);
  if (!parts) return null;
  const [seed, score, ms] = parts.slice(1).map((v) => parseInt(v, 36));
  return seed > 0 && seed <= 4294967295 && ms > 0 && ms <= 86400000
    ? { seed, score, ms }
    : null;
}
export const compare = (a, b) => Math.sign(a.score - b.score || b.ms - a.ms);
export function nextStreak(prev, today) {
  if (prev?.date === today) return prev;
  return {
    date: today,
    n:
      prev && Date.parse(today) - Date.parse(prev.date) === 86400000
        ? prev.n + 1
        : 1,
  };
}
