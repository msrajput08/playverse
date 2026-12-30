import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { Props } from "./catalog";
const bodies: [string, number, number, number][] = [
  ["Mercury", 88, 0.22, 0xc9a68f],
  ["Venus", 224.7, 0.31, 0xffc069],
  ["Earth", 365.25, 0.34, 0x4899ff],
  ["Mars", 687, 0.25, 0xff7953],
  ["Jupiter", 4333, 0.67, 0xffba86],
  ["Saturn", 10759, 0.55, 0xffd685],
  ["Uranus", 30687, 0.42, 0x75eeea],
  ["Neptune", 60190, 0.41, 0x586dfb],
];
export default function Solar({ finish }: Props) {
  const holder = useRef<HTMLDivElement>(null),
    rate = useRef(32),
    tilt = useRef(52);
  const [speed, S] = useState(32),
    [angle, A] = useState(52),
    [pick, P] = useState(2),
    [visited, V] = useState([2]),
    [flat, F] = useState(false);
  useEffect(() => {
    const canvas = document.createElement("canvas"),
      host = holder.current!;
    if (!canvas.getContext("webgl2")) {
      F(true);
      return;
    }
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(39, 1.6, 0.1, 100);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(800, 500);
    renderer.setClearColor(0x100d32);
    host.append(canvas);
    scene.add(
      new THREE.AmbientLight(0xffffff, 1.75),
      new THREE.PointLight(0xffe8c5, 140),
    );
    const sphere = new THREE.SphereGeometry(1, 32, 24);
    const sun = new THREE.Mesh(
      sphere,
      new THREE.MeshBasicMaterial({ color: 0xffce46 }),
    );
    scene.add(sun);
    const meshes = bodies.map(([name, , radius, color], i) => {
      const orbit = new THREE.Mesh(
        new THREE.RingGeometry(1.9 + i * 1.18, 1.925 + i * 1.18, 128),
        new THREE.MeshBasicMaterial({
          color: 0x655298,
          side: THREE.DoubleSide,
        }),
      );
      orbit.rotation.x = Math.PI / 2;
      const planet = new THREE.Mesh(
        sphere,
        new THREE.MeshStandardMaterial({ color }),
      );
      planet.scale.setScalar(radius);
      if (name === "Saturn") {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(1.22, 1.74, 70),
          new THREE.MeshBasicMaterial({
            color: 0xffdf9d,
            side: THREE.DoubleSide,
          }),
        );
        ring.rotation.x = 1.22;
        planet.add(ring);
      }
      scene.add(orbit, planet);
      return planet;
    });
    let days = 0,
      prev = 0;
    renderer.setAnimationLoop((t) => {
      days += Math.min((t - prev) / 1000, 0.1) * rate.current;
      prev = t;
      let a = (tilt.current * Math.PI) / 180;
      camera.position.set(0, 32 * Math.sin(a), 32 * Math.cos(a));
      camera.lookAt(0, 0, 0);
      meshes.forEach((m, i) => {
        let theta = i * 2.4 + (days * 2 * Math.PI) / bodies[i][1],
          orbit = 1.91 + i * 1.18;
        m.position.set(Math.cos(theta) * orbit, 0, Math.sin(theta) * orbit);
      });
      renderer.render(scene, camera);
    });
    return () => {
      renderer.setAnimationLoop(null);
      scene.traverse((m) => {
        if (m instanceof THREE.Mesh) {
          m.geometry.dispose();
          m.material.dispose();
        }
      });
      renderer.dispose();
      canvas.remove();
    };
  }, []);
  return (
    <div className="lab">
      <div ref={holder}>
        {flat && (
          <svg viewBox="-120 -120 240 240">
            <circle r="10" fill="#ffcc44" />
            {bodies.map(([name, d, r, c], i) => (
              <g key={name}>
                <circle r={20 + 12 * i} stroke="#59548a" fill="none" />
                <circle
                  cx={20 + 12 * i}
                  r={r * 10}
                  fill={"#" + c.toString(16).padStart(6, "0")}
                >
                  <animateTransform
                    attributeName="transform"
                    type="rotate"
                    from="0"
                    to="360"
                    dur={speed ? d / speed + "s" : "indefinite"}
                    repeatCount="indefinite"
                  />
                </circle>
              </g>
            ))}
          </svg>
        )}
      </div>
      <label>
        Days per second · {speed}
        <input
          type="range"
          min="0"
          max="365"
          value={speed}
          onChange={(e) => S((rate.current = +e.target.value))}
        />
      </label>
      {!flat && (
        <label>
          Tilt · {angle}°
          <input
            type="range"
            min="5"
            max="89"
            value={angle}
            onChange={(e) => A((tilt.current = +e.target.value))}
          />
        </label>
      )}
      <div className="row">
        {bodies.map(([name, , , c], i) => (
          <button
            key={name}
            style={{ borderBottom: "4px solid #" + c.toString(16) }}
            onClick={() => {
              P(i);
              V([...new Set([...visited, i])]);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <p>
        {bodies[pick][0]} · {bodies[pick][1]} Earth days per orbit
      </p>
      {visited.length === 8 && (
        <button onClick={() => finish(80, "All eight planets explored")}>
          Finish tour
        </button>
      )}
    </div>
  );
}
