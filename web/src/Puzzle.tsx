import { useEffect, useRef, useState } from "react";
import { type Props, rng } from "./catalog";
import { neighbors, toggle, generate, clues } from "./puzzles";
const colors = [
  "#fff",
  "#332544",
  "#5e50f4",
  "#ff457e",
  "#ffbf38",
  "#10cbaa",
  "#1a8aff",
  "#ff6928",
];
export default function Puzzle({ game: { id }, seed, finish }: Props) {
  const [answer] = useState(() => generate(id, seed)),
    [fixed] = useState(() => clues(id, answer, seed));
  const [c, C] = useState(fixed),
    [sel, S] = useState(-1),
    [moves, M] = useState(0),
    [msg, E] = useState(""),
    [pos, P] = useState(0),
    [ink, I] = useState(2);
  const [pegs, H] = useState([[4, 3, 2, 1], [], []]),
    [jugs, J] = useState([0, 0]),
    [river, R] = useState([0, 0, 0, 0]);
  const r = rng(seed),
    target = [1, 2, 4][r(3)],
    timer = useRef(0);
  const [echo] = useState(() => Array.from({ length: 12 }, () => r(4))),
    [length, L] = useState(3),
    [flash, F] = useState(-1),
    [watch, W] = useState(true);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (id !== "echo") return;
    W(true);
    P(0);
    const timers = echo
      .slice(0, length)
      .flatMap((v, i) => [
        setTimeout(() => F(v), 600 + i * 670),
        setTimeout(() => F(-1), 1050 + i * 670),
      ]);
    timers.push(setTimeout(() => W(false), length * 670 + 500));
    return () => timers.forEach(clearTimeout);
  }, [length, moves]);
  const win = () =>
    finish(
      Math.max(1, 500 - moves * 2),
      "Solved in " + (moves + 1) + " moves!",
    );
  function move(j: number) {
    if (!c[j] && neighbors(pos, 11).includes(j)) {
      P(j);
      M(moves + 1);
      if (j === 120) win();
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      const d = (
        { ArrowUp: -11, ArrowDown: 11, ArrowLeft: -1, ArrowRight: 1 } as Record<
          string,
          number
        >
      )[e.key];
      if (id === "maze" && d) {
        e.preventDefault();
        move(pos + d);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function grid(n: number, items: React.ReactNode[]) {
    return (
      <div
        className={"board puzzle " + id}
        style={{ gridTemplateColumns: "repeat(" + n + ",1fr)" }}
      >
        {items}
      </div>
    );
  }
  function body() {
    if (id === "river" || id === "cross")
      return (
        <div className="deck">
          {[0, 1].map((bank) => (
            <div key={bank} className="row">
              {bank ? "Far" : "Near"} bank{" "}
              {river.map((v, i) =>
                v !== bank ? null : (
                  <button
                    key={i}
                    disabled={bank !== river[0]}
                    onClick={() => {
                      const a = river.slice();
                      a[0] = 1 - bank;
                      a[i] = 1 - bank;
                      M(moves + 1);
                      if (a[2] === bank && (a[1] === bank || a[3] === bank)) {
                        E("Unsafe crossing! Try another passenger.");
                        return;
                      }
                      E("");
                      R(a);
                      if (a.every(Boolean)) win();
                    }}
                  >
                    {["🛶 Alone", "🐺", "🐐", "🥬"][i]}
                  </button>
                ),
              )}
            </div>
          ))}
        </div>
      );
    if (id === "jug")
      return (
        <div className="deck">
          <h2>Target · {target} L</h2>
          <div className="row">
            {[3, 5].map((v, i) => (
              <div key={v}>
                <div
                  className="jug"
                  style={{
                    background:
                      "linear-gradient(to top,#3daaff " +
                      (jugs[i] * 100) / v +
                      "%,#ffffff33 0)",
                  }}
                >
                  {jugs[i]} / {v} L
                </div>
                {["Fill", "Pour", "Empty"].map((x, k) => (
                  <button
                    key={x}
                    onClick={() => {
                      const a = jugs.slice(),
                        d = Math.min(a[i], 8 - v - a[1 - i]);
                      if (k === 1) {
                        a[i] -= d;
                        a[1 - i] += d;
                      } else a[i] = k === 0 ? v : 0;
                      J(a);
                      M(moves + 1);
                      if (a.includes(target)) win();
                    }}
                  >
                    {x}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      );
    if (id === "hanoi")
      return (
        <div className="row towers">
          {pegs.map((p, i) => (
            <button
              aria-label={"Peg " + (i + 1)}
              key={i}
              data-selected={sel === i}
              onClick={() => {
                if (sel < 0) {
                  if (p.length) S(i);
                  return;
                }
                if ((p.at(-1) ?? 9) > pegs[sel].at(-1)!) {
                  const h = pegs.map((t) => t.slice());
                  h[i].push(h[sel].pop()!);
                  H(h);
                  M(moves + 1);
                  if (h[2].length === 4) win();
                }
                S(-1);
              }}
            >
              {p.map((d) => (
                <i
                  key={d}
                  style={{ width: 20 * d + "%", background: colors[d + 1] }}
                />
              ))}
            </button>
          ))}
        </div>
      );
    if (id === "echo")
      return (
        <>
          <h2>
            {watch ? "Watch" : "Repeat"} · {length}
          </h2>
          {grid(
            2,
            colors.slice(2, 6).map((v, i) => (
              <button
                aria-label={"Pad " + i}
                key={i}
                style={{ background: v, opacity: flash === i ? 1 : 0.45 }}
                disabled={watch}
                onClick={() => {
                  F(i);
                  clearTimeout(timer.current);
                  timer.current = window.setTimeout(() => F(-1), 220);
                  if (echo[pos] !== i) {
                    E("Try that pattern again");
                    M(moves + 1);
                  } else if (pos === length - 1) {
                    E("");
                    if (length === 12) finish(120, "Perfect recall!");
                    else L(length + 1);
                  } else P(pos + 1);
                }}
              />
            )),
          )}
        </>
      );
    if (id === "maze")
      return grid(
        11,
        c.map((v, i) => (
          <button
            key={i}
            aria-label={"Step " + i}
            style={{ background: v ? "#182750" : "#d3f2ff" }}
            onClick={() => move(i)}
          >
            {i === pos ? "🦊" : i === 120 ? "🏆" : ""}
          </button>
        )),
      );
    if (id === "odd") {
      const [u, v] = [
        ["🍊", "🍑"],
        ["😃", "😄"],
        ["🐯", "🦁"],
        ["🌖", "🌔"],
        ["😐", "😑"],
      ][pos];
      const diff = rng(seed + pos * 73511)(36);
      return grid(
        6,
        c.slice(0, 36).map((_, i) => (
          <button
            key={i}
            onClick={() => {
              M(moves + 1);
              if (i === diff) pos === 4 ? win() : P(pos + 1);
            }}
          >
            {i === diff ? v : u}
          </button>
        )),
      );
    }
    if (id === "paint" || id === "draw") {
      function mark(i: number) {
        C((old) => {
          const a = old.slice(),
            j = i - (i % 15) * 2 + 14;
          a[i] = ink;
          if (id === "draw") a[224 - i] = a[j] = a[224 - j] = ink;
          return a;
        });
      }
      return (
        <>
          {grid(
            15,
            c.map((v, i) => (
              <button
                key={i}
                aria-label={"Pixel " + i}
                style={{ background: colors[v] }}
                onPointerDown={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId))
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  mark(i);
                }}
                onPointerEnter={(e) => {
                  if (e.buttons) mark(i);
                }}
                onClick={() => mark(i)}
              />
            )),
          )}
          <div className="row">
            {colors.map((v, i) => (
              <button
                aria-label={v}
                key={v}
                data-selected={i === ink}
                style={{ background: v, width: 32, height: 32, padding: 0 }}
                onClick={() => I(i)}
              />
            ))}
            <button
              onClick={() => {
                const a = document.createElement("a"),
                  canvas = document.createElement("canvas");
                canvas.width = canvas.height = 600;
                const ctx = canvas.getContext("2d")!;
                c.forEach((v, i) => {
                  ctx.fillStyle = colors[v];
                  ctx.fillRect((i % 15) * 40, Math.floor(i / 15) * 40, 40, 40);
                });
                a.href = canvas.toDataURL();
                a.download = "playverse.png";
                a.click();
              }}
            >
              Save PNG
            </button>
          </div>
        </>
      );
    }
    if (id === "sudoku" || id === "sum")
      return (
        <>
          {grid(
            id === "sum" ? 3 : 9,
            c.map((v, i) => (
              <button
                key={i}
                aria-label={"Square " + i}
                data-selected={i === sel}
                disabled={!!fixed[i]}
                onClick={() => S(i)}
              >
                {v || ""}
              </button>
            )),
          )}
          <div className="row digits">
            {Array.from({ length: 9 }, (_, i) => (
              <button
                key={i}
                disabled={sel === -1}
                onClick={() => {
                  M(moves + 1);
                  if (answer[sel] !== i + 1) {
                    E("Try another digit");
                    return;
                  }
                  E("");
                  const a = c.slice();
                  a[sel] = i + 1;
                  C(a);
                  S(-1);
                  if (a.every(Boolean)) win();
                }}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </>
      );
    return grid(
      id === "bubbles" ? 6 : id === "lights" ? 5 : 4,
      c.map((v, i) => (
        <button
          key={i}
          aria-label={"Tile " + i}
          data-lit={!!v}
          disabled={id === "pairs" && (v < 0 || sel === i || sel === -2)}
          onClick={() => {
            let a = c.slice();
            M(moves + 1);
            if (id === "pairs") {
              if (sel < 0) {
                S(i);
                return;
              }
              if (c[sel] === v) {
                a[sel] = a[i] = -1;
                S(-1);
                if (a.every((x) => x < 0)) win();
              } else {
                S(-2);
                a[i] += 10;
                a[sel] += 10;
                timer.current = window.setTimeout(() => {
                  C(c);
                  S(-1);
                }, 740);
              }
            } else if (id === "slides") {
              let j = a.indexOf(0);
              if (!neighbors(j, 4).includes(i)) return;
              a[j] = v;
              a[i] = 0;
              if (a.every((x, k) => x === (k + 1) % 16)) win();
            } else if (id === "lights") {
              toggle(a, i);
              if (!a.some(Boolean)) win();
            } else {
              a[i] = 1;
              if (a.every(Boolean)) win();
            }
            C(a);
          }}
        >
          {id === "pairs"
            ? v === -1
              ? "✓"
              : sel === i || v >= 10
                ? ["🦊", "🐼", "🐻", "🐸", "🐯", "🐨", "🐰", "🐵"][v % 10]
                : "?"
            : id === "slides"
              ? v || ""
              : ""}
        </button>
      )),
    );
  }
  return (
    <>
      {body()}
      <div className="status" role="status">
        {msg ||
          (!["paint", "draw", "echo"].includes(id) ? "Moves · " + moves : "")}
      </div>
    </>
  );
}
