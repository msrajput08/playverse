import { paths } from "./motion";
// One unit per square. Orthographic projection keeps every rank the same
// width so the WebGL board and the accessible DOM board share hit targets.
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const palettes = [
  ["#e4dfbd", "#527063"],
  ["#d9e3e6", "#58758c"],
  ["#e8c38c", "#905335"],
  ["#f2dee2", "#906680"],
  ["#d5d0c5", "#505357"],
  ["#ffdda7", "#c3874b"],
];
const PI = Math.PI;
function shape(type) {
  const groups = [[], [], []];
  function add(g, x = 0, y = 0, z = 0, m = 0, a = 0) {
    g.rotateY(a);
    g.translate(x, y, z);
    groups[m].push(g.index ? g.toNonIndexed() : g);
  }
  function turn(profile, m = 0) {
    add(
      new T.LatheGeometry(
        profile.map(([r, h]) => new T.Vector2(r, h)),
        30,
      ),
      0,
      0,
      0,
      m,
    );
  }
  function bead(r, x, y, z, m = 0) {
    add(new T.SphereGeometry(r, 20, 14), x, y, z, m);
  }
  function ring(r, y, t = 0.011, m = 1) {
    add(new T.TorusGeometry(r, t, 6, 30).rotateX(PI / 2), 0, y, 0, m);
  }
  turn([
    [0, 0],
    [0.31, 0],
    [0.35, 0.015],
    [0.37, 0.046],
    [0.37, 0.071],
    [0.36, 0.085],
    [0.36, 0.095],
    [0.32, 0.13],
    [0.308, 0.149],
    [0.31, 0.16],
    [0.32, 0.17],
    [0.316, 0.19],
    [0.29, 0.205],
    [0.25, 0.222],
    [0.227, 0.25],
    [0, 0.25],
  ]);
  ring(0.363, 0.088, 0.012);
  ring(0.305, 0.155, 0.006, 2);
  const h = { k: 0.858, q: 0.79, p: 0.58, b: 0.67, r: 0.62, n: 0.31 }[type];
  if (type === "r") {
    turn([
      [0.27, 0.2],
      [0.254, 0.25],
      [0.245, 0.33],
      [0.234, 0.53],
      [0.23, 0.575],
      [0.27, 0.59],
      [0.28, 0.61],
      [0.28, 0.64],
      [0.328, 0.687],
      [0.328, 0.765],
      [0.195, 0.765],
      [0.195, 0.7],
      [0, 0.7],
    ]);
    ring(0.277, 0.62);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      add(
        new RoundedBoxGeometry(0.175, 0.135, 0.13, 2, 0.019),
        Math.sin(a) * 0.26,
        0.813,
        Math.cos(a) * 0.26,
        0,
        a,
      );
    }
  } else if (type === "n") {
    turn([
      [0.27, 0.205],
      [0.256, 0.23],
      [0.274, 0.246],
      [0.274, 0.28],
      [0.245, 0.303],
      [0, 0.303],
    ]);
    ring(0.271, 0.266);
    const outline = new T.Shape();
    outline.moveTo(-0.265, 0.29);
    outline.bezierCurveTo(-0.24, 0.446, -0.08, 0.428, -0.032, 0.624);
    outline.lineTo(-0.135, 0.554);
    outline.lineTo(-0.208, 0.587);
    outline.lineTo(-0.314, 0.54);
    outline.bezierCurveTo(-0.405, 0.545, -0.445, 0.62, -0.38, 0.702);
    outline.lineTo(-0.211, 0.92);
    outline.lineTo(-0.18, 1.07);
    outline.lineTo(-0.08, 1.002);
    outline.lineTo(-0.02, 1.101);
    outline.lineTo(0.025, 1.014);
    outline.bezierCurveTo(0.31, 0.928, 0.35, 0.61, 0.247, 0.287);
    outline.closePath();
    add(
      new T.ExtrudeGeometry(outline, {
        depth: 0.145,
        bevelSegments: 6,
        bevelThickness: 0.066,
        bevelSize: 0.026,
        curveSegments: 10,
      }).translate(0, 0, -0.0725),
    );
    for (let s of [-1, 1]) {
      bead(0.029, -0.176, 0.842, s * 0.139, 2);
      bead(0.014, -0.18, 0.847, s * 0.161, 1);
      bead(0.018, -0.359, 0.642, s * 0.132, 2);
      for (let j = 0; j < 7; j++) {
        const u = j / 7;
        const line = new T.CatmullRomCurve3([
          new T.Vector3(
            0.025 + 0.225 * Math.sin(u * 1.7),
            0.99 - 0.48 * u,
            s * 0.115,
          ),
          new T.Vector3(
            0.003 + 0.19 * Math.sin(u * 2),
            0.951 - 0.47 * u,
            s * 0.142,
          ),
          new T.Vector3(
            -0.02 + 0.138 * Math.sin(u * 2),
            0.892 - 0.49 * u,
            s * 0.14,
          ),
        ]);
        add(new T.TubeGeometry(line, 8, 0.012, 6), 0, 0, 0, 0);
      }
    }
  } else {
    turn([
      [0.26, 0.21],
      [0.235, 0.25],
      [0.19, 0.3],
      [0.155, 0.336],
      [0.137, (h + 0.34) / 2],
      [0.13, h - 0.118],
      [0.158, h - 0.071],
      [0.22, h - 0.05],
      [0.254, h - 0.025],
      [0.255, h],
      [0.232, h + 0.02],
      [0.165, h + 0.033],
      [0, h + 0.04],
    ]);
    ring(0.236, h + 0.012, 0.009);
    ring(0.16, h - 0.07, 0.012, 0);
    if (type === "p") bead(0.218, 0, h + 0.196, 0);
    if (type === "b") {
      turn([
        [0.15, h],
        [0.15, h + 0.05],
        [0.207, h + 0.119],
        [0.224, h + 0.184],
        [0.199, h + 0.25],
        [0.112, h + 0.353],
        [0.034, h + 0.42],
        [0, h + 0.45],
      ]);
      bead(0.052, 0, h + 0.445, 0, 1);
      add(
        new RoundedBoxGeometry(0.035, 0.212, 0.18, 2, 0.01).rotateZ(0.67),
        -0.056,
        h + 0.312,
        0.083,
        2,
      );
    }
    if (type === "q") {
      turn([
        [0.16, h],
        [0.188, h + 0.088],
        [0.284, h + 0.262],
        [0.24, h + 0.263],
        [0.137, h + 0.18],
        [0, h + 0.179],
      ]);
      ring(0.19, h + 0.09);
      for (let i = 0; i < 9; i++) {
        const a = (2 * PI * i) / 9;
        add(
          new T.ConeGeometry(0.066, 0.175, 9).rotateX(0.34),
          0.251 * Math.sin(a),
          h + 0.24,
          0.251 * Math.cos(a),
          0,
          a,
        );
        bead(0.035, 0.284 * Math.sin(a), h + 0.329, 0.284 * Math.cos(a), 1);
      }
      bead(0.113, 0, h + 0.259, 0);
      bead(0.045, 0, h + 0.383, 0, 1);
    }
    if (type === "k") {
      turn([
        [0.155, h],
        [0.196, h + 0.066],
        [0.21, h + 0.111],
        [0.276, h + 0.206],
        [0.273, h + 0.24],
        [0.203, h + 0.279],
        [0.11, h + 0.295],
        [0, h + 0.296],
      ]);
      ring(0.205, h + 0.1);
      ring(0.269, h + 0.236, 0.012);
      add(
        new RoundedBoxGeometry(0.088, 0.323, 0.081, 2, 0.012),
        0,
        h + 0.426,
        0,
        1,
      );
      add(
        new RoundedBoxGeometry(0.265, 0.088, 0.082, 2, 0.012),
        0,
        h + 0.47,
        0,
        1,
      );
    }
  }
  const g = mergeGeometries(
    groups.map((a) => mergeGeometries(a)),
    true,
  );
  // Leave a visible gutter between neighbouring bases and behind pawns.
  const width = type === "p" ? 0.71 : 0.86;
  g.scale(width, type === "p" ? 0.69 : 0.78, width);
  return g;
}
function canvasTexture(w, h, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d"), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function grain(seed) {
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let x = 0; x < w; x++) {
      const line = rand() * 10;
      for (let y = 0; y < h; y++) {
        const u =
          x +
          3 * Math.sin(y * 0.013 + x * 0.003) +
          5 * Math.sin(y * 0.004 + x * 0.06);
        const k = 4 * (x + w * y),
          v =
            222 +
            line +
            6 * Math.sin(u * 1.3) +
            7 * Math.sin(u * 0.37) +
            12 * rand();
        img.data[k] = img.data[k + 1] = img.data[k + 2] = v;
        img.data[k + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  });
}
export function makeTable(el, lost) {
  const renderer = new T.WebGLRenderer({
    canvas: el,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera();
  let raf,
    previous = "",
    lastFen,
    prevFlip,
    angle,
    cos,
    sin,
    disposed = false,
    latest;
  renderer.shadowMap.enabled = true;
  // Cache the static shadow pass during travel. The contact disc follows
  // the piece each frame and the full shadow returns on landing.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = T.PCFShadowMap;
  const compact =
    navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio * 1.15, compact ? 1.15 : 1.5),
  );
  const mats = [],
    maps = [],
    geos = [];
  const mat = (color, shine = 36, specular = 0x333333, props = {}) => {
    const m = new T.MeshPhongMaterial({
      color,
      shininess: shine,
      specular,
      ...props,
    });
    mats.push(m);
    return m;
  };
  const make = (g, m, x, y, z) => {
    const mesh = new T.Mesh(g, m);
    geos.push(g);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  };
  const gold = mat(0xc28c46, 58, 0xe5c587),
    edge = mat(0x321b11),
    fine = mat(0x121119);
  const wood = grain(5);
  maps.push(wood);
  const oak = mat(0x603923, 36, 0x444444, { map: wood });
  for (const [size, y, height, m] of [
    [8.76, -0.221, 0.16, edge],
    [8.72, -0.145, 0.045, gold],
    [8.72, -0.073, 0.134, oak],
    [8.157, -0.025, 0.05, gold],
    [8.08, -0.018, 0.041, edge],
  ]) {
    const mesh = make(
      new RoundedBoxGeometry(size, height, size, 2, 0.04),
      m,
      0,
      y,
      0,
    );
    mesh.receiveShadow = true;
  }
  const grid = new T.PlaneGeometry(1, 1).rotateX(-PI / 2),
    tex = grain(431);
  maps.push(tex);
  const tiles = Array.from({ length: 64 }, (_, i) => {
    const g = grid.clone();
    const uv = g.attributes.uv;
    for (let t = 0; t < 4; t++)
      uv.setXY(t, ((i % 8) + uv.getX(t)) / 8, (((i * 3) % 8) + uv.getY(t)) / 8);
    const tile = make(
      g,
      mat(0xffffff, 46, 0x292323, { map: tex }),
      (i % 8) - 3.5,
      0.004,
      Math.floor(i / 8) - 3.5,
    );
    tile.receiveShadow = true;
    return tile;
  });
  const legends = [false, true].map((flip) => {
    const labels = canvasTexture(1536, 1536, (c, w) => {
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "bold 37px Georgia";
      c.fillStyle = "#f8da9e";
      for (let i = 0; i < 8; i++) {
        const u = (w * (0.865 + i)) / 8.73;
        c.fillText((flip ? "HGFEDCBA" : "ABCDEFGH")[i], u, w * 0.9805);
        c.fillText(String(flip ? i + 1 : 8 - i), w * 0.0195, u);
      }
    });
    maps.push(labels);
    const material = new T.MeshBasicMaterial({
      map: labels,
      transparent: true,
      depthWrite: false,
    });
    mats.push(material);
    return make(
      new T.PlaneGeometry(8.73, 8.73).rotateX(-PI / 2),
      material,
      0,
      0.012,
      0,
    );
  });
  scene.add(new T.HemisphereLight(0xfff6e5, 0x9b7664, 1.4));
  const key = new T.DirectionalLight(0xffebc7, 1.77);
  key.position.set(-4, 9, 3);
  key.castShadow = true;
  const shadowSize = compact ? 512 : 1024;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(key.shadow.camera, {
    left: -6.5,
    right: 6.5,
    top: 6.5,
    bottom: -6.5,
    near: 0.1,
    far: 25,
  });
  key.shadow.normalBias = 0.008;
  key.shadow.bias = -0.00028;
  key.shadow.radius = 2;
  scene.add(key);
  const rim = new T.DirectionalLight(0xcce3ff, 1.9);
  rim.position.set(4, 4, -5);
  scene.add(rim);
  const shapes = Object.fromEntries([..."prnbqk"].map((c) => [c, shape(c)]));
  const ivory = mat(0xf8e5be, 46, 0xaaaa99),
    onyx = mat(0x373439, 42, 0x89827e);
  const contact = canvasTexture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 23, 64, 64, 64);
    g.addColorStop(0, "#100807e0");
    g.addColorStop(0.5, "#12090066");
    g.addColorStop(1, "#00000000");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  maps.push(contact);
  const shade = new T.MeshBasicMaterial({
    map: contact,
    transparent: true,
    depthWrite: false,
  });
  mats.push(shade);
  const pieces = Array.from({ length: 32 }, () => {
    const m = make(shapes.p, [ivory, gold, fine], 0, 0, 0);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.contact = make(
      new T.PlaneGeometry(0.96, 0.96).rotateX(-PI / 2),
      shade,
      0,
      0.014,
      0,
    );
    return m;
  });
  function resize() {
    if (disposed || !el.clientWidth || !latest) return;
    renderer.setSize(el.clientWidth, el.clientHeight, false);
    renderer.render(scene, camera);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(el);
  el.addEventListener("webglcontextlost", lost);
  let lifted, dragFrame;
  const flights = new Map();
  function positionDrag(mesh, x, y) {
    const rect = latest.board.getBoundingClientRect();
    mesh.position.set(
      ((x - rect.left) / rect.width) * 8 - 4,
      0.37,
      ((y - rect.top) / rect.height) * 8 - 4,
    );
    mesh.userData.contact.position.set(mesh.position.x, 0.013, mesh.position.z);
  }
  function moveDrag(x, y) {
    if (!lifted || disposed) return false;
    lifted.userData.pointer = [x, y];
    if (!dragFrame)
      dragFrame = requestAnimationFrame(() => {
        dragFrame = 0;
        if (lifted && !disposed && lifted.userData.pointer) {
          positionDrag(lifted, ...lifted.userData.pointer);
          renderer.render(scene, camera);
        }
      });
    return true;
  }
  function update(state) {
    latest = state;
    const {
      skin,
      style,
      flip,
      selected,
      hint,
      squares,
      drag,
      last,
      angle: tilt,
      hide0,
      hide2,
      fen,
    } = state;
    const stamp = [
      skin,
      style,
      flip,
      selected,
      hint,
      fen,
      last?.from,
      last?.to,
      tilt,
      hide0,
      hide2,
      drag?.x,
      drag?.y,
    ].join("/");
    if (stamp === previous) return;
    previous = stamp;
    lifted = null;
    const rotate = angle !== tilt;
    angle = tilt;
    cos = Math.cos((tilt * PI) / 180);
    sin = Math.sin((tilt * PI) / 180);
    if (rotate) {
      camera.position.set(0, cos * 16, sin * 16);
      camera.lookAt(0, 0, 0);
      Object.assign(camera, {
        left: -4.43,
        right: 4.43,
        top: 4 * cos + 0.86,
        bottom: -4 * cos - 0.56,
        near: 0.1,
        far: 60,
      });
      camera.updateProjectionMatrix();
    }
    legends.forEach((m, i) => (m.visible = !hide0 && Number(!!flip) === i));
    const [light, dark] = palettes[skin] || palettes[2];
    const colors = [
      ["#f5ddb1", "#242128"],
      ["#fff1db", "#1d4251"],
      ["#f0d3a0", "#642e20"],
    ][style] || ["#f5ddb1", "#242128"];
    ivory.color.set(colors[0]);
    onyx.color.set(colors[1]);
    pieces.forEach((m) => {
      m.visible = false;
      m.userData.contact.visible = false;
    });
    const xy = (s) => [
      (s.charCodeAt(0) - 100.5) * (flip ? -1 : 1),
      (4.5 - Number(s[1])) * (flip ? -1 : 1),
    ];
    if (
      hide2 ||
      prevFlip !== flip ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      flights.clear();
    else if (lastFen !== fen) {
      if (last?.before !== lastFen) flights.clear();
      else
        for (const path of paths(last, state.dragged)) {
          flights.delete(path.from);
          flights.set(path.to, { ...path, origin: xy(path.from), time: null });
        }
    }
    const moving = [];
    const heightScale = Math.min(1, (0.56 * cos) / sin);
    let n = 0;
    for (let j = 0; j < 64; j++) {
      const i = flip ? 63 - j : j,
        p = squares[i],
        s = "abcdefgh"[i % 8] + (8 - Math.floor(i / 8));
      const tile = tiles[j];
      tile.material.color.set(((j % 8) + Math.floor(j / 8)) % 2 ? dark : light);
      if (selected === s)
        tile.material.color.lerp(new T.Color("#92c7ac"), 0.72);
      else if (hint.includes(s)) tile.material.color.set("#9ac5ae");
      else if (last?.from === s || last?.to === s)
        tile.material.color.lerp(new T.Color("#f5c956"), 0.55);
      if (!p) {
        flights.delete(s);
        continue;
      }
      const mesh = pieces[n++];
      mesh.userData.square = s;
      mesh.visible = true;
      mesh.geometry = shapes[p.type];
      // Limit overlap on steeper saved camera settings. Keep the square and
      // raycast coordinate systems identical at every angle.
      mesh.scale.y = heightScale;
      mesh.userData.contact.scale.setScalar(p.type === "p" ? 0.84 : 1);
      mesh.material[0] = p.color === "w" ? ivory : onyx;
      mesh.rotation.y =
        p.type === "n" ? (p.color === "w" ? 0.35 : PI + 0.35) : 0;
      const [x, z] = xy(s);
      mesh.position.set(x, selected === s ? 0.105 : 0.01, z);
      const sh = mesh.userData.contact;
      sh.visible = true;
      sh.position.set(x, 0.014, z);
      mesh.castShadow = !(drag?.from === s || flights.has(s));
      if (drag?.from === s) {
        lifted = mesh;
        lifted.userData.pointer = null;
        positionDrag(mesh, drag.x, drag.y);
        flights.delete(s);
      } else if (flights.has(s))
        moving.push({ mesh, x, z, flight: flights.get(s) });
    }
    renderer.shadowMap.needsUpdate = true;
    prevFlip = flip;
    lastFen = fen;
    function draw(t) {
      if (disposed) return;
      for (const { mesh, x, z, flight } of moving) {
        if (!flights.has(flight.to)) continue;
        flight.time ??= t - 6;
        const [x0, z0] = flight.origin;
        const f = Math.min(1, Math.max(0, t - flight.time) / flight.duration);
        // Smooth acceleration, with a shallow arc and soft deceleration.
        const v = 1 - (1 - f) ** 3 * (1 + 2.5 * f);
        mesh.position.set(
          x0 + (x - x0) * v,
          0.01 + 0.12 * Math.sin(v * PI),
          z0 + (z - z0) * v,
        );
        mesh.userData.contact.position.set(
          mesh.position.x,
          0.013,
          mesh.position.z,
        );
        if (f === 1) {
          mesh.castShadow = true;
          renderer.shadowMap.needsUpdate = true;
          flights.delete(flight.to);
        }
      }
      if (moving.some((m) => flights.has(m.flight.to)))
        raf = requestAnimationFrame(draw);
      renderer.render(scene, camera);
    }
    cancelAnimationFrame(raf);
    if (rotate) resize();
    raf = requestAnimationFrame(draw);
  }
  const ray = new T.Raycaster();
  return {
    update,
    moveDrag,
    hit(x, y) {
      const b = el.getBoundingClientRect();
      ray.setFromCamera(
        new T.Vector2(
          ((x - b.left) / b.width) * 2 - 1,
          1 - ((y - b.top) / b.height) * 2,
        ),
        camera,
      );
      return ray.intersectObjects(
        pieces.filter((p) => p.visible),
        false,
      )[0]?.object.userData.square;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(dragFrame);
      observer.disconnect();
      el.removeEventListener("webglcontextlost", lost);
      cancelAnimationFrame(raf);
      for (const resource of new Set([
        ...mats,
        ...maps,
        ...geos,
        ...Object.values(shapes),
        grid,
      ]))
        resource.dispose();
      key.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
