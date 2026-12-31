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
let ctx, tapNoise;
function contact(capture) {
  const t = ctx.currentTime;
  if (!tapNoise) {
    tapNoise = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * 0.085),
      ctx.sampleRate,
    );
    const samples = tapNoise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  // Short filtered impacts with a second, lighter knock on captures.
  for (const [delay, frequency, volume] of capture
    ? [
        [0, 610, 0.95],
        [0.043, 1370, 0.48],
      ]
    : [[0, 1040, 0.72]]) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    src.buffer = tapNoise;
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    filter.Q.value = 2.3;
    gain.gain.setValueAtTime(volume, t + delay);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.082);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t + delay);
  }
}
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
  if (kind === "move" || kind === "capture") return contact(kind === "capture");
  let end = kind === "mate" ? 0.38 : 0.085,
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
