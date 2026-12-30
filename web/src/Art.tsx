import { useId } from "react";
import type { Game } from "./catalog";
export const palette = [
  "#9953ed,#40178f",
  "#453fe9,#171345",
  "#ff685b,#b41154",
  "#32cdad,#036e68",
  "#108fff,#143282",
  "#ffb548,#f04a22",
  "#f75093,#882571",
  "#6495ff,#4033c1",
  "#42c4ff,#2360cc",
  "#bc74ff,#7e23ad",
];
export const bg = (i: number) => "linear-gradient(135deg," + palette[i] + ")";
const star = "M0 -12 Q2 -2 10 0 Q2 2 0 12 Q-2 2 -10 0 Q-2 -2 0 -12";
export function Rocket() {
  const k = useId();
  return (
    <svg viewBox="0 0 560 300" aria-hidden="true">
      <defs>
        {[
          ["#fff", "#a5b2f7"],
          ["#ff9964", "#eb244e"],
          ["#69ffff", "#2349ac"],
          ["#ffdf68", "#ff635e"],
          ["#ebb3ff", "#7351fa"],
        ].map(([a, b], i) => (
          <linearGradient key={i} id={k + i} x2=".3" y2="1">
            <stop stopColor={a} />
            <stop offset="1" stopColor={b} />
          </linearGradient>
        ))}
      </defs>
      <g transform="translate(445 71) rotate(-22)">
        <circle r="53" fill={"url(#" + k + "3)"} />
        <path
          d="M-51 -14Q-137 -5 -69 8T89 0Q106 -8 52 -13"
          fill="none"
          stroke="#ffe69b"
          strokeWidth="9"
        />
        <path
          d="M-44 24Q0 39 44 26"
          stroke="#ee5362"
          opacity=".5"
          strokeWidth="8"
          fill="none"
        />
      </g>
      {Array.from({ length: 42 }, (_, i) => (
        <path
          key={i}
          d={star}
          transform={
            "translate(" +
            ((i * 213) % 540) +
            " " +
            ((i * 53) % 300) +
            ") scale(" +
            (i % 4 === 0 ? 0.8 : 0.19) +
            ")"
          }
          fill={i % 3 ? "white" : "#ffdf59"}
        />
      ))}
      <path
        d="M-32 361 Q82 244 246 205 L251 166 Q30 220 -32 361"
        fill="#e671ff"
        opacity=".58"
      />
      <g transform="translate(277 146) rotate(-34)" strokeLinejoin="round">
        <path d="M-75 -18 Q-132 -28 -234 0 Q-132 28 -75 18" fill="#ff7a46" />
        <path d="M-78 -11 L-196 0 -78 12" fill="#fff682" />
        <rect x="-92" y="-29" width="37" height="58" fill="#282477" rx="9" />
        <path
          d="M-4 -36 Q-47 -99 -109 -67 L-65 -26 M-4 36 Q-47 99 -109 67 L-65 26"
          fill={"url(#" + k + "1)"}
          stroke="#e73459"
          strokeWidth="4"
        />
        <path
          d="M-72 -31Q25 -82 128 0Q25 82 -72 31Z"
          fill={"url(#" + k + "0)"}
        />
        <path
          d="M61 -37Q97 -27 128 0Q97 27 61 37Q81 0 61 -37"
          fill={"url(#" + k + "1)"}
        />
        <ellipse cx="-58" rx="8" ry="36" fill="#6352bf" />
        <circle cx="22" cy="3" r="33" fill="#948ed2" />
        <circle cx="22" r="31" fill="#36308a" stroke="white" strokeWidth="5" />
        <circle cx="22" r="23" fill={"url(#" + k + "2)"} />
        <ellipse
          cx="16"
          cy="-10"
          rx="10"
          ry="5"
          fill="white"
          transform="rotate(-20)"
        />
        <path d="M-7 0Q-58 -16 -118 0 Q-58 16 -7 0" fill={"url(#" + k + "1)"} />
      </g>
      <circle cx="526" cy="340" r="120" fill={"url(#" + k + "4)"} />
      <ellipse
        cx="501"
        cy="247"
        rx="24"
        ry="9"
        fill="#6f50dc"
        opacity=".5"
        transform="rotate(-19 501 247)"
      />
      <circle cx="100" cy="70" r="23" fill={"url(#" + k + "4)"} />
    </svg>
  );
}
const icons: Record<string, string> = {
  rail: "🚆",
  solar: "☀️",
  stack: "🏗️",
  collision: "🔮",
  bricks: "🧱",
  signal: "🚦",
  spy: "🕵️",
  thirty: "🛸",
  mime: "🎭",
  dots: "▦",
  chain: "🦅",
  circuit: "🔋",
  pairs: "🌼",
  gravity: "🪐",
  traffic: "🏎️",
  atlas: "🌎",
  paint: "🎨",
  math: "× ÷",
  balance: "⚖",
  snake: "🐍",
  slides: "15",
  discs: "● ◯",
  sequence: "1 3  ?",
  echo: "◉",
  clock: "⏰",
  lights: "💡",
  nim: "💎",
  riddles: "?",
  maze: "🧭",
  chem: "⚗",
  capital: "🗼",
  pendulum: "⏱",
  hanoi: "🗻",
  odd: "👀",
  reflex: "⚡",
  binary: "101",
  planets: "🛸",
  bubbles: "🫧",
  angle: "📐",
  duomath: "2+3",
  draw: "🦋",
  twins: "🛩",
  jug: "💧",
  cross: "🐺",
  sum: "∑",
  words: "ABC",
  keys: "⌨",
  store: "🏪",
};
export function Art({ game: g }: { game: Game }) {
  const k = useId(),
    id = g.id;
  return (
    <div
      className={"art " + id}
      style={{ background: bg(g.color) }}
      aria-hidden="true"
    >
      {id === "orbit" ? (
        <Rocket />
      ) : (
        <svg viewBox="0 0 260 160">
          <defs>
            <linearGradient id={k} x2=".25" y2="1">
              <stop stopColor="#fff" />
              <stop offset=".67" stopColor="#fff8e0" />
              <stop offset="1" stopColor="#d0bbff" />
            </linearGradient>
          </defs>
          {Array.from({ length: 16 }, (_, i) => (
            <path
              key={i}
              transform={
                "translate(" +
                (((i * 97) % 246) + 6) +
                " " +
                ((i * 43) % 159) +
                ") scale(" +
                (i % 3 === 0 ? 0.7 : 0.26) +
                ")"
              }
              d={star}
              fill="white"
              opacity={i % 3 ? 0.45 : 0.85}
            />
          ))}
          <g className="pop">
            {id === "chess" ? (
              <g>
                <g
                  transform="translate(168 93) rotate(14)"
                  fill="#25204b"
                  stroke="#494071"
                  strokeWidth="4"
                >
                  <circle cy="-25" r="22" />
                  <path d="M-14 -4L-26 30 H26 L14 -4Z" />
                  <rect x="-33" y="28" width="66" height="15" rx="7" />
                </g>
                <g
                  fill={"url(#" + k + ")"}
                  transform="translate(103 80) rotate(-12)"
                  stroke="#d4bef4"
                  strokeWidth="2"
                >
                  <path d="M-40 37Q-62 -4 -7 -49L-7 -63L7 -54L20 -62L19 -45Q36 -30 45 -5L33 6L8 -6L-3 -3Q26 14 29 37Z" />
                  <circle cx="17" cy="-30" r="4" fill="#2a1d56" />
                  <path
                    d="M-30 12Q-33 -14 -8 -37"
                    stroke="#cab4e7"
                    strokeWidth="6"
                    fill="none"
                  />
                  <rect x="-46" y="34" width="83" height="19" rx="6" />
                </g>
              </g>
            ) : id === "chroma" ? (
              ["#2272ff", "#ffb217", "#ff3759"].map((c, i) => (
                <g
                  key={c}
                  transform={
                    "translate(" +
                    (91 + i * 39) +
                    " " +
                    (i === 1 ? 70 : 86) +
                    ") rotate(" +
                    (i - 1) * 23 +
                    ")"
                  }
                >
                  <rect
                    width="75"
                    height="110"
                    x="-37"
                    y="-55"
                    rx="11"
                    stroke="white"
                    strokeWidth="5"
                    fill={c}
                  />
                  <text
                    y="21"
                    fontWeight="900"
                    fontSize="63"
                    textAnchor="middle"
                    fill="white"
                  >
                    {[2, 4, 7][i]}
                  </text>
                  <circle cx="-23" cy="-41" r="5" fill="white" />
                </g>
              ))
            ) : id === "pairs" ? (
              ["#ffad33", "#79cc44"].map((c, i) => (
                <g
                  key={c}
                  transform={
                    "translate(" +
                    (96 + 68 * i) +
                    " 80) rotate(" +
                    (i ? 14 : -15) +
                    ")"
                  }
                >
                  <rect
                    width="90"
                    height="105"
                    x="-45"
                    y="-52"
                    rx="13"
                    fill="#fff9da"
                    stroke={c}
                    strokeWidth="6"
                  />
                  <g fill="#ff9931">
                    <path d="M-32 -32L-11 -19H11L32 -32V4L0 33L-32 4Z" />
                  </g>
                  <path d="M-32 4Q-7 -2 0 22Q7 -2 32 4L0 33Z" fill="white" />
                  <circle cx="-13" r="4" />
                  <circle cx="13" r="4" />
                  <circle cy="19" r="5" />
                </g>
              ))
            ) : id === "gravity" ? (
              <g transform="translate(130 80) rotate(-25)">
                <circle r="58" fill="#ff9736" />
                <path
                  stroke="#ffcf52"
                  strokeWidth="16"
                  d="M-56 -7H56M-46 -31H46M-45 32H45"
                />
                <path
                  d="M-56 -13 C-245 19 241 26 56 -13"
                  fill="none"
                  stroke="white"
                  strokeWidth="10"
                />
                <circle cx="87" cy="49" r="12" fill="#73dfff" />
              </g>
            ) : id === "four" || id === "sudoku" ? (
              <g transform="translate(130 80) rotate(-9)">
                <rect
                  x="-68"
                  y="-63"
                  width="136"
                  height="126"
                  rx="14"
                  fill={id === "four" ? "#2447ac" : "white"}
                />
                {Array.from({ length: 16 }, (_, i) =>
                  id === "four" ? (
                    <circle
                      key={i}
                      cx={(i % 4) * 32 - 48}
                      cy={Math.floor(i / 4) * 30 - 45}
                      r="12"
                      fill={i < 3 ? "#172963" : i % 3 ? "#ffdc36" : "#ff4949"}
                    />
                  ) : (
                    <text
                      key={i}
                      x={(i % 4) * 32 - 57}
                      y={Math.floor(i / 4) * 30 - 34}
                      fontWeight="900"
                      fontSize="28"
                      fill={i % 3 ? "#5840c9" : "#f26a37"}
                    >
                      {[1, 3, 4, 2, 4, 2, 1, 3, 3, 1, 2, 4, 2, 4, 3, 1][i]}
                    </text>
                  ),
                )}
              </g>
            ) : id === "xo" ? (
              <g
                transform="rotate(-14 130 80)"
                strokeWidth="22"
                strokeLinecap="round"
                fill="none"
              >
                <circle cx="174" cy="90" r="35" stroke="#65efff" />
                <path d="M55 30L117 103M117 30L55 103" stroke="white" />
              </g>
            ) : (
              <text
                x="130"
                y="111"
                fontSize={icons[id]?.length > 2 ? 62 : 92}
                fontWeight="900"
                textAnchor="middle"
                fill="white"
                transform="rotate(-10 130 80)"
              >
                {icons[id]}
              </text>
            )}
          </g>
        </svg>
      )}
    </div>
  );
}
