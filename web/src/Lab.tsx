import { useState, type ReactNode } from "react";
import { rng, type Props } from "./catalog";
export default function Lab({ game: { id }, seed, finish }: Props) {
  const [a, A] = useState(10),
    [b, B] = useState(10),
    [day, D] = useState(1),
    [cash, C] = useState(100),
    [msg, M] = useState(""),
    [run, R] = useState(0);
  const r = rng(seed),
    goal = 100 + r(260);
  function slider(
    name: string,
    v: number,
    set: (v: number) => void,
    max: number,
  ) {
    return (
      <label>
        {name} · {v}
        <input
          type="range"
          min="1"
          max={max}
          value={v}
          onChange={(e) => {
            R(0);
            set(+e.target.value);
          }}
        />
      </label>
    );
  }
  if (id === "store") {
    const weather = rng(seed + day * 121297)(8),
      cost = 4,
      demand = Math.max(0, weather + 16 - b);
    return (
      <div className="quiz">
        <h2>
          Day {day} / 7 · ₹{cash}
        </h2>
        <p>{msg}</p>
        <h1>🍋 🏪 🍋</h1>
        <p>
          {weather > 4 ? "Sunny" : "Cloudy"} · Lemons cost ₹4 each. Unsold stock
          spoils overnight.
        </p>
        {slider("Lemons", a, A, Math.min(40, Math.floor(cash / cost)))}
        {slider("Selling price ₹", b, B, 25)}
        <button
          disabled={a * cost > cash}
          onClick={() => {
            let sold = Math.min(a, demand),
              next = cash - cost * a + sold * b;
            M("Sold " + sold + " of " + a + " · Net ₹" + (next - cash));
            if (day === 7 || next < 4) finish(next, "Final balance · ₹" + next);
            else {
              C(next);
              D(day + 1);
              A(Math.min(a, Math.floor(next / 4)));
            }
          }}
        >
          Open stall
        </button>
      </div>
    );
  }
  let scene: ReactNode,
    controls: ReactNode,
    note = "",
    hit = false;
  if (id === "gravity") {
    const distance = ((b * b) / a) * 5;
    const path =
      "M20 202 Q" +
      (20 + distance / 2) +
      " " +
      (202 - distance / 2) +
      " " +
      (20 + distance) +
      " 202";
    hit = Math.abs(distance - goal) <= 15;
    scene = (
      <>
        <path
          d={path}
          fill="none"
          stroke="#ffffff80"
          strokeDasharray="6 6"
          strokeWidth="3"
        />
        <rect x={goal + 5} y="206" width="30" height="9" fill="#28ffd8" />
        <circle key={run} r="9" fill="#ffd541">
          {run ? (
            <animateMotion dur="1.2s" path={path} fill="freeze" />
          ) : (
            <animateMotion dur="1s" path="M20 202L20 202" fill="freeze" />
          )}
        </circle>
      </>
    );
    controls = (
      <>
        {slider("Gravity (m/s²)", a, A, 25)}
        {slider("Speed (m/s)", b, B, 40)}
        <button onClick={() => R(run + 1)}>Launch at 45°</button>
      </>
    );
    note =
      "Range = speed² / gravity · " +
      (distance / 5).toFixed(1) +
      " m · Target " +
      (goal / 5).toFixed(1) +
      " m";
  } else if (id === "pendulum") {
    const t = 2 * Math.PI * Math.sqrt(b / 10 / a);
    scene = (
      <g key={a * 100 + b}>
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="-14 210 20;14 210 20;-14 210 20"
          calcMode="spline"
          keySplines=".42 0 .58 1;.42 0 .58 1"
          dur={t + "s"}
          repeatCount="indefinite"
        />
        <path stroke="white" strokeWidth="4" d={"M210 20v" + b * 9} />
        <circle cx="210" cy={20 + b * 9} r="17" fill="#ffcd4f" />
      </g>
    );
    note =
      "Small-angle period · " +
      t.toFixed(2) +
      " s. Tune to 2 seconds (±0.05 s).";
    hit = Math.abs(t - 2) <= 0.05;
    controls = (
      <>
        {slider("Gravity (m/s²)", a, A, 25)}
        {slider("Length (dm)", b, B, 20)}
      </>
    );
  } else if (id === "balance") {
    const w = 2 + r(8),
      v = 1 + r(8),
      tilt = Math.max(-22, Math.min(22, a * b - v * w));
    scene = (
      <>
        <path d="M210 135L240 210H180Z" fill="#927efa" />
        <g transform={"rotate(" + tilt + " 210 135)"}>
          <rect x="24" y="130" width="372" height="10" rx="5" fill="white" />
          <circle cx={210 - v * 14} cy="107" r="22" fill="#ffad32" />
          <circle cx={210 - b * 14 * -1} cy="107" r="22" fill="#55fdea" />
        </g>
      </>
    );
    note =
      "Left torque · " +
      w +
      " × " +
      v +
      " = " +
      w * v +
      " N·m   /   Right · " +
      a * b +
      " N·m";
    hit = !tilt;
    controls = (
      <>
        {slider("Right force (N)", a, A, 12)}
        {slider("Distance (m)", b, B, 12)}
      </>
    );
  } else {
    const target = 10 + r(64),
      x = (deg: number) => 210 + 165 * Math.sin((deg * Math.PI) / 180),
      y = (deg: number) => 200 - 165 * Math.cos((deg * Math.PI) / 180);
    scene = (
      <>
        <path d="M12 202H408M210 200V15" stroke="white" strokeDasharray="6 4" />
        <path
          d={
            "M" + (420 - x(a)) + " " + y(a) + " L210 200 L" + x(a) + " " + y(a)
          }
          stroke="#ffcc44"
          strokeWidth="5"
          fill="none"
        />
        <circle
          cx={x(target)}
          cy={y(target)}
          r="7"
          stroke="cyan"
          strokeWidth="5"
          fill="none"
        />
      </>
    );
    controls = slider("Incident angle (°)", a, A, 85);
    note =
      "Reflection angle equals the angle of incidence, measured from the normal.";
    hit = a === target;
  }
  return (
    <div className="lab">
      <svg viewBox="0 0 420 230">{scene}</svg>
      <p>{note}</p>
      {controls}
      {hit && (id !== "gravity" || run > 0) && (
        <button onClick={() => finish(100, "Experiment complete!")}>
          Target reached · Finish
        </button>
      )}
    </div>
  );
}
