import { useEffect, useRef, useState } from "react";
import { rng, type Props } from "./catalog";
export default function Arcade({ game: { id }, seed, level, finish }: Props) {
  const ref = useRef<HTMLCanvasElement>(null),
    [playing, start] = useState(false),
    [pause, P] = useState(false);
  const command = useRef(""),
    paused = useRef(false);
  const snake = id === "snake",
    road = id === "traffic",
    twin = id === "twins";
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!,
      r = rng(seed);
    let frame = 0,
      last = 0,
      score = 0,
      elapsed = 0,
      next = 1.7,
      lane = 0,
      dir = 1,
      food = 108,
      tail = [147, 146, 145],
      dead = false;
    const objects: { x: number; l: number; bonus: boolean; small: boolean }[] =
      [];
    const stars = Array.from({ length: 89 }, () => [r(640), r(360), r(3) + 1]);
    function key(e: KeyboardEvent) {
      if (e.target instanceof HTMLButtonElement && e.key === " ") return;
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          " ",
          "a",
          "w",
          "s",
          "d",
        ].includes(e.key)
      ) {
        e.preventDefault();
        if (!e.repeat) command.current = e.key;
      }
    }
    function sprite(sprite: string, x: number, y: number, n = 38) {
      ctx.font = n + 'px "Noto Color Emoji",sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(sprite, x, y);
    }
    function draw(time: number) {
      const dt =
        last && playing && !paused.current
          ? Math.min(0.05, (time - last) / 1000)
          : 0;
      last = time;
      elapsed += dt;
      const fill = ctx.createLinearGradient(0, 0, 0, 360);
      fill.addColorStop(0, road ? "#153941" : "#100c38");
      fill.addColorStop(1, road ? "#109079" : "#452693");
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, 640, 360);
      ctx.fillStyle = "#aaafff";
      for (let [x, y, d] of stars)
        ctx.fillRect((x + 640 - ((elapsed * d * 30) % 640)) % 640, y, d, d);
      if (snake) {
        ctx.fillStyle = "#191841";
        ctx.fillRect(120, 0, 400, 360);
        if (playing && elapsed > next) {
          const delta = (
            {
              ArrowUp: -20,
              w: -20,
              ArrowDown: 20,
              s: 20,
              ArrowRight: 1,
              d: 1,
              ArrowLeft: -1,
              a: -1,
            } as Record<string, number>
          )[command.current];
          if (delta && delta !== -dir) dir = delta;
          command.current = "";
          next = elapsed + 0.21 - level * 0.045;
          let n = tail[0] + dir;
          if (
            n < 0 ||
            n >= 360 ||
            Math.abs((n % 20) - (tail[0] % 20)) > 1 ||
            tail.slice(0, -1).includes(n)
          )
            dead = true;
          else {
            tail.unshift(n);
            if (n === food) {
              score += 10;
              if (tail.length === 360) dead = true;
              else while (tail.includes(food)) food = r(360);
            } else tail.pop();
          }
        }
        tail.forEach((n, i) => {
          ctx.fillStyle = i ? "#36f2bc" : "#feee5c";
          ctx.fillRect(
            121 + (n % 20) * 20,
            1 + Math.floor(n / 20) * 20,
            18,
            18,
          );
        });
        sprite(
          "🍎",
          130 + (food % 20) * 20,
          10 + Math.floor(food / 20) * 20,
          18,
        );
      } else {
        if (command.current && dt) {
          lane = 1 - lane;
          command.current = "";
        }
        if (road) {
          ctx.fillStyle = "#373656";
          ctx.fillRect(0, 65, 640, 230);
        }
        const line = (l: number) => (l ? 234 : 126);
        ctx.strokeStyle = "#ffffff60";
        ctx.setLineDash([22, 20]);
        ctx.beginPath();
        ctx.moveTo(0, 180);
        ctx.lineTo(640, 180);
        ctx.stroke();
        if (elapsed > next) {
          objects.push({
            x: 669,
            l: r(2),
            bonus: r(4) === 0,
            small: twin && !!r(2),
          });
          next =
            elapsed + Math.max(0.52, 1.16 - level * 0.14 - elapsed * 0.009);
        }
        sprite(road ? "🏎️" : twin ? "🛸" : "🚀", 90, line(lane), 50);
        if (twin) sprite("🛸", 90, line(1 - lane), 27);
        for (let j = objects.length - 1; j >= 0; j--) {
          const o = objects[j];
          o.x -= dt * (205 + level * 45 + Math.min(200, elapsed * 4));
          sprite(
            o.bonus ? "⭐" : road ? "🚙" : twin ? "🔺" : "☄️",
            o.x,
            line(o.l),
            o.small ? 23 : 41,
          );
          if (Math.abs(o.x - 90) < 34 && (o.small ? 1 - lane : lane) === o.l) {
            if (o.bonus) {
              score += 5;
              objects.splice(j, 1);
            } else dead = true;
          } else if (o.x < 35) {
            objects.splice(j, 1);
            score++;
          }
        }
      }
      ctx.fillStyle = "white";
      ctx.font = "bold 22px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("✦ " + score, 20, 30);
      if (dead) {
        finish(score);
        return;
      }
      frame = requestAnimationFrame(draw);
    }
    function hide() {
      if (document.hidden && playing) {
        paused.current = true;
        P(true);
      }
    }
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("keydown", key);
    draw(0);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [playing]);
  return (
    <>
      <canvas
        ref={ref}
        width="640"
        height="360"
        onPointerDown={() => {
          command.current = " ";
        }}
      />
      <div className="row">
        {!playing ? (
          <button
            className="white"
            onClick={(e) => {
              e.currentTarget.blur();
              start(true);
            }}
          >
            Start game
          </button>
        ) : (
          <>
            <button
              onClick={() => {
                paused.current = !pause;
                P(!pause);
              }}
            >
              {pause ? "Resume" : "Pause"}
            </button>
            {snake ? (
              ["←", "↑", "↓", "→"].map((x, i) => (
                <button key={x} onClick={() => (command.current = "awsd"[i])}>
                  {x}
                </button>
              ))
            ) : (
              <button onClick={() => (command.current = " ")}>
                Switch lanes
              </button>
            )}
          </>
        )}
      </div>
    </>
  );
}
