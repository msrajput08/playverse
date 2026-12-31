export function dice(seed) {
  let value = seed | 0;
  return (n) => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return Math.floor((value / 4294967296) * n);
  };
}
export function mix(items, roll) {
  let bag = items.slice();
  for (let i = bag.length - 1; i > 0; i--) {
    let j = roll(i + 1);
    [bag[j], bag[i]] = [bag[i], bag[j]];
  }
  return bag;
}
export function save(key, obj) {
  try {
    const platform = globalThis.pvPlatform;
    if (platform?.state) {
      platform.state[key] = obj;
      platform.changed?.();
      return;
    }
    localStorage["pv2-" + key] = JSON.stringify(obj);
  } catch {}
}
export function read(key, fallback) {
  try {
    if (globalThis.pvPlatform?.state)
      return structuredClone(globalThis.pvPlatform.state[key] ?? fallback);
    return JSON.parse(localStorage["pv2-" + key]) ?? fallback;
  } catch {
    return fallback;
  }
}
let ctx;
// Short diegetic clicks and impacts only.
export function sound(kind = "move") {
  if (
    globalThis.pvPlatform?.muted ||
    globalThis.pvPlatform?.paused ||
    !read("audio", true) ||
    !window.AudioContext
  )
    return;
  try {
    playEffect(kind);
  } catch {
    // A restricted audio context must never interrupt committing a move.
  }
}
function playEffect(kind) {
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  let end = kind === "mate" ? 0.38 : kind === "capture" ? 0.17 : 0.085,
    t = ctx.currentTime;
  const osc = ctx.createOscillator(),
    gain = ctx.createGain();
  osc.frequency.setValueAtTime(
    { mate: 880, move: 340, capture: 240, click: 720, deal: 490, hit: 120 }[
      kind
    ] || 420,
    t,
  );
  osc.frequency.exponentialRampToValueAtTime(65, t + end);
  gain.gain.setValueAtTime(0.09, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + end);
  osc.type = "triangle";
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + end);
}
