import { useEffect, useRef } from "react";
import { Bodies, Composite, Engine } from "matter-js";
import type { Props } from "./catalog";
export default function Blocks({ finish, game: { id } }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!,
      engine = Engine.create(),
      stack = id === "stack";
    const ground = Bodies.rectangle(200, 430, stack ? 240 : 400, 40, {
      isStatic: true,
    });
    Composite.add(engine.world, ground);
    let frame = 0,
      step = 0,
      last = 0,
      ended = false,
      x = 200;
    const colors = ["#ffbf51", "#6decf1", "#ff6b88", "#967ffe", "#49edb5"];
    function drop(e: PointerEvent) {
      if (
        (stack && engine.world.bodies.length >= 11) ||
        ended ||
        step - last < 24
      )
        return;
      last = step;
      const p = stack ? x : (e.offsetX * 400) / canvas.clientWidth;
      Composite.add(
        engine.world,
        stack
          ? Bodies.rectangle(p, 20, 98, 32, { chamfer: { radius: 5 } })
          : Bodies.circle(p, 22, 18, { restitution: 0.87 }),
      );
    }
    function draw() {
      step++;
      Engine.update(engine, 1000 / 60);
      ctx.clearRect(0, 0, 400, 440);
      x = 200 + 135 * Math.sin(step * 0.036);
      if (stack) {
        ctx.fillStyle = "#fff9";
        ctx.fillRect(x - 49, 4, 98, 8);
      }
      for (const [i, b] of engine.world.bodies.entries()) {
        ctx.fillStyle = i ? colors[i % 5] : "#8067cc";
        ctx.beginPath();
        b.vertices.forEach((v) => ctx.lineTo(v.x, v.y));
        ctx.closePath();
        ctx.fill();
        if (b.position.y > 460) {
          if (stack) {
            ended = true;
            finish(Math.max(0, i - 1), "Tower toppled");
            return;
          }
          Composite.remove(engine.world, b);
        }
      }
      if (!stack && engine.world.bodies.length > 60)
        Composite.remove(engine.world, engine.world.bodies[1]);
      if (stack && engine.world.bodies.length === 11 && step - last > 100) {
        ended = true;
        finish(100, "Ten blocks balanced!");
        return;
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    canvas.addEventListener("pointerdown", drop);
    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("pointerdown", drop);
      Engine.clear(engine);
    };
  }, []);
  return (
    <canvas
      aria-label="Tap to drop"
      width="400"
      height="440"
      ref={ref}
      style={{ maxWidth: 400, touchAction: "none" }}
    />
  );
}
