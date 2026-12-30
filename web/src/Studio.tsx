import { useState, useEffect, useRef } from "react";
import { type Props, rng, shuffle } from "./catalog";
const lines = ["🟡", "🔵", "🟢"];
const chains = [
  ["Grass", "Grasshopper", "Frog", "Snake"],
  ["Algae", "Krill", "Penguin", "Leopard seal"],
  ["Oak leaves", "Caterpillar", "Robin", "Hawk"],
  ["Seeds", "Mouse", "Snake", "Eagle"],
];
const prompts = [
  "Flying a kite",
  "Playing chess",
  "Building a snowman",
  "Making a pizza",
  "Riding a horse",
  "Landing on the moon",
  "Eating spicy noodles",
  "Skiing",
  "Fixing a bicycle",
  "Walking a dog",
  "Swimming",
  "Reading a scary story",
  "Blowing bubbles",
  "Catching a bus",
  "Being a robot",
  "Walking in a storm",
  "Hitting a six",
  "Lifting weights",
  "Getting a haircut",
  "Finding a treasure",
];
export default function Studio(props: Props) {
  const {
    seed,
    finish,
    game: { id },
  } = props;
  const [score, B] = useState(0),
    [t, T] = useState(0),
    [arr, A] = useState(id === "signal" ? [2, 1, 2, 3] : [0, 0, 0]),
    [n, N] = useState(4),
    [reveal, V] = useState(false),
    [time, D] = useState(60),
    [running, start] = useState(false);
  useEffect(() => {
    if (id !== "mime" || !running) return;
    if (time <= 0) {
      finish(score, "You guessed " + score + "!");
      return;
    }
    const timer = setTimeout(() => D(time - 1), 1000);
    return () => clearTimeout(timer);
  }, [running, time]);
  if (id === "dots") return <Boxes {...props} />;
  if (id === "thirty") return <Survive {...props} />;
  const r = rng(seed + 134353 * t);
  if (id === "spy") {
    const spy = r(n),
      word = [
        "Astronaut",
        "Elephant",
        "Bookshop",
        "Airport",
        "Island",
        "Football",
        "Bicycle",
        "Mountain",
        "Ice cream",
        "Hospital",
        "Firefighter",
        "Lion",
        "Restaurant",
        "School",
        "Train",
        "Ocean",
        "Piano",
        "Cartoon",
        "Sandcastle",
        "Cinema",
      ][r(20)];
    return (
      <div className="deck">
        {!running ? (
          <>
            <h2>{n} players</h2>
            <input
              aria-label="Players"
              type="range"
              value={n}
              min="3"
              max="8"
              onChange={(e) => N(+e.target.value)}
            />
            <button onClick={() => start(true)}>Deal roles</button>
          </>
        ) : score < n ? (
          <>
            <h2>Player {score + 1}</h2>
            {reveal ? (
              <>
                <h2>{score === spy ? "You are the impostor" : word}</h2>
                <button
                  onClick={() => {
                    V(false);
                    B(score + 1);
                  }}
                >
                  Hide and pass
                </button>
              </>
            ) : (
              <button onClick={() => V(true)}>Show only my role</button>
            )}
          </>
        ) : (
          <>
            <h2>Discuss and vote</h2>
            <div className="row">
              {Array.from({ length: n }, (_, i) => (
                <button
                  key={i}
                  onClick={() =>
                    finish(
                      +(i === spy),
                      (i === spy ? "Caught! " : "Escaped! ") +
                        "Player " +
                        (spy + 1) +
                        " was the impostor.",
                    )
                  }
                >
                  Player {i + 1}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }
  if (id === "mime")
    return (
      <div className="deck">
        {!running ? (
          <button onClick={() => start(true)}>Start acting</button>
        ) : (
          <>
            <b>
              {time} s · {score} correct
            </b>
            <h2>{shuffle(prompts, rng(seed))[t % prompts.length]}</h2>
            <div className="row">
              <button onClick={() => T(t + 1)}>Pass</button>
              <button
                onClick={() => {
                  B(score + 1);
                  T(t + 1);
                }}
              >
                Guessed!
              </button>
            </div>
          </>
        )}
      </div>
    );
  if (id === "chain") {
    const chain = shuffle(chains, rng(seed))[t];
    return (
      <div className="deck">
        <b>Chain {t + 1} of 4</b>
        <h2>{chain.slice(0, score).join(" → ") || "Find the producer"}</h2>
        <div className="row">
          {shuffle(chain, r).map((v, i) => (
            <button
              key={i}
              disabled={chain.indexOf(v) < score}
              onClick={() => {
                if (chain[score] !== v) {
                  V(true);
                  return;
                }
                V(false);
                if (score === 3) {
                  if (t === 3) finish(100, "Food webs mastered");
                  else {
                    T(t + 1);
                    B(0);
                  }
                } else B(score + 1);
              }}
            >
              {v}
            </button>
          ))}
        </div>
        {reveal && "Try again. Who gets energy from the previous organism?"}
      </div>
    );
  }
  if (id === "circuit") {
    const target = r(5) + 1;
    return (
      <div className="lab">
        <h2>Target · {target} A</h2>
        <svg viewBox="0 0 300 150">
          <path
            d="M60 67V30H240V120H60V83M39 67H81M49 83H71"
            fill="none"
            stroke="white"
            strokeWidth="4"
          />
          <path
            d="M240 42l12 10 -24 10 24 10 -24 10 24 10 -12 10"
            fill="none"
            stroke="#ffcb39"
            strokeWidth="5"
          />
          <circle
            cx="150"
            cy="76"
            r="29"
            fill={score / n === target ? "#fedd49" : "#7775bf"}
          />
          <text x="150" y="82" textAnchor="middle">
            {(score / n).toFixed(1)} A
          </text>
        </svg>
        <label>
          Voltage · {score} V
          <input
            type="range"
            min="0"
            max="30"
            value={score}
            onChange={(e) => B(+e.target.value)}
          />
        </label>
        <label>
          Resistance · {n} Ω
          <input
            type="range"
            min="1"
            max="12"
            value={n}
            onChange={(e) => N(+e.target.value)}
          />
        </label>
        Current = Voltage / Resistance{" "}
        {score / n === target && (
          <button onClick={() => finish(100, "Circuit complete")}>
            Finish
          </button>
        )}
      </div>
    );
  }
  const train = r(3),
    hold = 1 + r(3),
    next = rng(seed + 134353 * (t + 1))(3),
    cars = arr.map(() => r(3));
  return (
    <div className="deck">
      <b>
        Turn {t + 1} / 20 · {score} pts
      </b>
      {id === "rail" ? (
        <>
          <h2>
            🚆 {lines[train]} · {hold} turns
          </h2>
          <p>Next train {lines[next]}</p>
          {arr.map((v, i) => (
            <button
              key={i}
              disabled={v > 0}
              onClick={() => {
                const a = arr.map((z, j) =>
                    j === i ? hold - 1 : Math.max(0, z - 1),
                  ),
                  points = score + (train === i ? 20 : 10);
                if (t === 19) finish(points);
                else {
                  A(a);
                  B(points);
                  T(t + 1);
                }
              }}
            >
              {lines[i]} Platform {i + 1} · {v ? "Busy for " + v : "Open"}
            </button>
          ))}
        </>
      ) : (
        <>
          {arr.map((v, i) => (
            <button
              key={i}
              onClick={() => {
                const a = arr.map((z, j) => (j === i ? 0 : z) + cars[j]),
                  points = score + v;
                if (Math.max(...a) >= 10 || t === 19)
                  finish(
                    points,
                    (Math.max(...a) >= 10 ? "Traffic jam" : "Shift complete") +
                      " · " +
                      points +
                      " cars cleared",
                  );
                else {
                  A(a);
                  B(points);
                  T(t + 1);
                }
              }}
            >
              {["North", "East", "South", "West"][i]} · {v} waiting (+{cars[i]}){" "}
              <progress max="10" value={v} />
            </button>
          ))}
        </>
      )}
    </div>
  );
}
function Boxes({ finish }: Props) {
  const [edges, E] = useState(Array(24).fill(0)),
    [boxes, B] = useState(Array(9).fill(0)),
    [turn, T] = useState(1);
  function move(i: number) {
    let e = edges.slice();
    e[i] = turn;
    E(e);
    const b = boxes.map((v, j) => {
      let top = j,
        left = 12 + j + Math.floor(j / 3);
      return (
        v || ([top, top + 3, left, left + 1].every((k) => e[k]) ? turn : 0)
      );
    });
    if (b.every(Boolean)) {
      const first = b.filter((v) => v === 1).length;
      finish(
        Math.max(first, 9 - first),
        "Player " +
          (first > 4 ? 1 : 2) +
          " wins · " +
          first +
          " – " +
          (9 - first),
      );
    }
    if (b.every((v, j) => v === boxes[j])) T(3 - turn);
    B(b);
  }
  return (
    <>
      <h2>Player {turn}</h2>
      <div className="boxes">
        {Array.from({ length: 49 }, (_, j) => {
          let x = j % 7,
            y = Math.floor(j / 7);
          if (x % 2 && y % 2)
            return (
              <strong key={j}>
                {["", "🟡", "🔴"][boxes[((y - 1) / 2) * 3 + (x - 1) / 2]]}
              </strong>
            );
          if (!(x % 2 || y % 2)) return <i key={j} />;
          const i =
            x % 2 ? (y / 2) * 3 + (x - 1) / 2 : 12 + (y - 1) * 2 + x / 2;
          return (
            <button
              aria-label={"Edge " + i}
              key={j}
              disabled={!!edges[i]}
              style={{
                background: ["#ffffff30", "#ffdf4e", "#f94068"][edges[i]],
              }}
              onClick={() => move(i)}
            />
          );
        })}
      </div>
    </>
  );
}
function Survive({ seed, finish }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    [running, start] = useState(false);
  useEffect(() => {
    if (!running) return;
    let c = canvas.current!,
      ctx = c.getContext("2d")!,
      x = 160,
      elapsed = 0,
      prev = 0,
      f = 0,
      r = rng(seed);
    const shards = Array.from({ length: 10 }, (_, i) => ({
      x: r(300) + 10,
      y: -60 * i,
    }));
    function point(e: PointerEvent) {
      x = Math.max(10, Math.min(310, (e.offsetX * 320) / c.clientWidth));
    }
    function key(e: KeyboardEvent) {
      x = Math.max(
        10,
        Math.min(
          310,
          x + (e.key === "ArrowLeft" ? -16 : e.key === "ArrowRight" ? 16 : 0),
        ),
      );
    }
    function frame(now: number) {
      let dt = prev ? Math.min(0.04, (now - prev) / 1000) : 0;
      elapsed += dt;
      prev = now;
      ctx.clearRect(0, 0, 320, 370);
      ctx.fillStyle = "#72fadc";
      ctx.beginPath();
      ctx.arc(x, 330, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ff6585";
      for (let o of shards) {
        o.y += dt * (155 + elapsed * 7);
        if (o.y > 390) {
          o.y -= 600;
          o.x = r(300) + 10;
        }
        ctx.beginPath();
        ctx.moveTo(o.x - 10, o.y - 10);
        ctx.lineTo(o.x + 10, o.y - 10);
        ctx.lineTo(o.x, o.y + 11);
        ctx.fill();
        if (Math.hypot(o.x - x, o.y - 330) < 18) {
          finish(Math.floor(elapsed), "Survived " + elapsed.toFixed(1) + " s");
          return;
        }
      }
      ctx.fillStyle = "white";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText(Math.ceil(30 - elapsed) + " s", 12, 30);
      if (elapsed >= 30) finish(30, "You survived!");
      else f = requestAnimationFrame(frame);
    }
    window.addEventListener("keydown", key);
    c.addEventListener("pointermove", point);
    c.addEventListener("pointerdown", point);
    f = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(f);
      window.removeEventListener("keydown", key);
      c.removeEventListener("pointermove", point);
      c.removeEventListener("pointerdown", point);
    };
  }, [running]);
  return running ? (
    <canvas
      ref={canvas}
      width="320"
      height="370"
      style={{ width: "min(100%,360px)", touchAction: "none" }}
    />
  ) : (
    <button className="white" onClick={() => start(true)}>
      Start countdown
    </button>
  );
}
