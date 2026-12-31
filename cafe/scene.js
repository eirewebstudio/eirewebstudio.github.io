// Scroll story: a 3D cup stays on screen while you scroll. Milk is poured, then a croissant and a cake arrive.
// Drag spins things. Falls back to the drawn cup if WebGL is missing.
(() => {
  const story = document.querySelector(".story"), root = document.documentElement, canvas = document.getElementById("cup3d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch (e) { return; }
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const T = Math.PI * 2, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  cam.position.z = 24;

  // Soft, warm studio for the reflections
  const room = new THREE.Scene(); room.background = new THREE.Color(0x8d7a78);
  const lamp = (color, power, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  lamp(0xffffff, 7, 4, 10, -8, 3, 5); lamp(0xfff3e6, 5, 1.6, 12, 8, 1, 4); lamp(0xffffff, 4, 10, 5, 0, 10, 2); lamp(0xffffff, 2, 5, 9, 7, 2, -7); lamp(0x2a1218, 1, 10, 3, 0, -9, 3);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(room, 0.02).texture;

  const sun = new THREE.DirectionalLight(0xfff8f0, 1.0); sun.position.set(-7, 11, 12);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 7; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 40 });
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xc09a90, 0.34));

  const lin = c => new THREE.Color(c).convertSRGBToLinear();
  const glaze = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color: lin(color), roughness: 0.38, clearcoat: 0.9, clearcoatRoughness: 0.1, envMapIntensity: 0.42, side: THREE.DoubleSide, ...o });
  const matte = (color, o = {}) => new THREE.MeshStandardMaterial({ color: lin(color), roughness: 0.8, envMapIntensity: 0.4, ...o });
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const lathe = pts => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(90), 96);
  const tube = (pts, r, z = 1) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0))), 64, r, 20); g.scale(1, 1, z); return g; };
  const holder = () => { const o = new THREE.Group(), inner = new THREE.Group(); inner.position.y = -0.95; o.add(inner); scene.add(o); return [o, inner]; };

  // Saucer and cup share one pivot, so they sit together when they get the same pose
  const [saucer, sIn] = holder(), [cup, cIn] = holder(), orange = glaze(0xf0561a), white = glaze(0xfff4ee);
  add(sIn, lathe([[0.01, -0.08], [1.1, -0.09], [1.3, -0.06], [2.2, 0.1], [2.85, 0.3], [2.94, 0.35], [2.86, 0.39], [2.2, 0.22], [1.35, 0.07], [1.15, 0.03], [0.01, 0.03]]), white);
  add(cIn, lathe([[0.01, 0.02], [0.8, 0.02], [0.98, 0.08], [1.36, 0.52], [1.62, 1.08], [1.76, 1.62], [1.79, 1.74]]), orange);
  add(cIn, lathe([[1.79, 1.74], [1.755, 1.79], [1.71, 1.74], [1.67, 1.55], [1.53, 1.05], [1.2, 0.5], [0.01, 0.3]]), white);
  add(cIn, tube([[1.45, 0.6], [2.05, 0.5], [2.5, 0.86], [2.42, 1.36], [1.95, 1.5], [1.66, 1.42]], 0.16, 1.35), orange);

  const drawn = paint => { const c = document.createElement("canvas"); c.width = c.height = 1024; paint(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
  const crema = drawn(g => {
    const r = g.createRadialGradient(480, 470, 40, 512, 512, 512);
    r.addColorStop(0, "#c07a41"); r.addColorStop(0.68, "#a05827"); r.addColorStop(0.93, "#743b16"); r.addColorStop(1, "#54260d"); g.fillStyle = r; g.fillRect(0, 0, 1024, 1024);
  });
  const rosette = drawn(g => {
    const k = 1024 / 344; g.setTransform(k, 0, 0, k, -168 * k, -168 * k); g.lineCap = "round"; g.strokeStyle = "#fff3e4"; g.shadowColor = "rgba(255,226,196,.8)"; g.shadowBlur = 9;
    g.lineWidth = 17; g.stroke(new Path2D("M340 210q-22-34-46-14t46 62q70-42 46-62t-46 14M250 252q22 62 90 66 68-4 90-66M224 296q34 70 116 74 82-4 116-74M222 350q42 66 118 70 76-4 118-70M246 408q38 46 94 48 56-2 94-48"));
    g.lineWidth = 8; g.stroke(new Path2D("M340 236v262"));
  });
  const wet = o => new THREE.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.25, envMapIntensity: 0.4, ...o });
  const coffee = add(cIn, new THREE.CircleGeometry(1.675, 96), wet({ map: crema }), 0, 1.56), art = add(cIn, new THREE.CircleGeometry(1.64, 96), wet({ map: rosette, transparent: true, depthWrite: false }), 0, 1.575);
  coffee.rotation.x = art.rotation.x = -Math.PI / 2; coffee.castShadow = art.castShadow = false;

  // Milk jug with a spout on the left, and the milk that leaves it
  const jug = new THREE.Group(), steel = new THREE.MeshPhysicalMaterial({ color: 0xdfe2e8, metalness: 0.85, roughness: 0.2, envMapIntensity: 0.95, side: THREE.DoubleSide }); scene.add(jug);
  const body = lathe([[0.01, -1.2], [0.95, -1.2], [1.08, -1.1], [1.12, -0.6], [1.02, 0.1], [0.84, 0.72], [0.86, 1.05], [0.94, 1.22]]), bp = body.attributes.position;
  for (let i = 0; i < bp.count; i++) { // pull the rim out into a spout
    const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), up = Math.max(0, (y - 0.35) / 0.87), side = Math.max(0, -x / Math.hypot(x, z) || 0) ** 9;
    bp.setXYZ(i, x - side * up * up * 0.62, y + side * up * up * 0.16, z * (1 - side * up * 0.3));
  }
  body.computeVertexNormals(); add(jug, body, steel);
  add(jug, tube([[0.9, 0.85], [1.5, 0.95], [1.82, 0.45], [1.7, -0.3], [1.06, -0.62]], 0.12, 1.5), steel);
  const milkIn = add(jug, new THREE.CircleGeometry(0.84, 48), glaze(0xfffaf2), 0, 0.72); milkIn.rotation.x = -Math.PI / 2;
  const lip = new THREE.Object3D(); lip.position.set(-1.5, 1.3, 0); jug.add(lip);
  const milk = add(scene, new THREE.BufferGeometry(), glaze(0xfffaf2, { envMapIntensity: 0.3 })); milk.frustumCulled = false;

  // Croissant: a rolled crescent with overlapping ridges, darker where it baked most
  const croissant = new THREE.Group(); scene.add(croissant);
  {
    const N = 260, K = 40, pos = [], col = [], idx = [], light = lin(0xf9c878), mid = lin(0xe79a3b), dark = lin(0xa9541a), c = new THREE.Color();
    for (let i = 0; i <= N; i++) for (let j = 0; j <= K; j++) {
      const t = i / N * 2 - 1, f = j / K * T, a = t * 1.42;
      const roll = (Math.abs(t) * 4.2 + 0.5 + Math.cos(f - 0.6) * 0.16) % 1, step = Math.pow(1 - roll, 0.55); // each roll starts high and dips under the next
      const r = (0.02 + 1.02 * Math.pow(Math.cos(t * Math.PI / 2 * 0.995), 0.95)) * (0.8 + 0.23 * step), flake = 1 + 0.012 * Math.sin(f * 17 + i * 0.35);
      const out = 1.75 + Math.cos(f) * r * flake;
      pos.push(Math.sin(a) * out, Math.cos(a) * out - 1.05, Math.sin(f) * r * 0.9 * flake);
      c.copy(light).lerp(mid, Math.min(1, step * 1.5)).lerp(dark, Math.max(0, step - 0.55) * 1.1 * (0.6 + 0.4 * Math.sin(f * 9 + i * 0.21))); if (roll > 0.9) c.lerp(dark, 0.5);
      col.push(c.r, c.g, c.b);
      if (i < N && j < K) { const q = i * (K + 1) + j; idx.push(q, q + K + 1, q + 1, q + 1, q + K + 1, q + K + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    add(croissant, g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.45, clearcoatRoughness: 0.35, envMapIntensity: 0.4, side: THREE.DoubleSide }));
  }

  // Slice of carrot cake
  const cake = new THREE.Group(), cakeIn = new THREE.Group(); cake.add(cakeIn); scene.add(cake); cakeIn.position.set(0, -1.05, -1.35);
  {
    const wedge = (r, h, y, mat, b = 0.035) => { const s = new THREE.Shape(), w = 0.46; s.moveTo(0, 0); s.lineTo(Math.sin(-w) * r, Math.cos(w) * r); s.absarc(0, 0, r, Math.PI / 2 + w, Math.PI / 2 - w, true); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 40 }); g.rotateX(-Math.PI / 2); g.translate(0, y, 3.1); return add(cakeIn, g, mat); };
    const crumb = drawn(g => {
      g.fillStyle = "#b8702c"; g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 5200; i++) { g.fillStyle = ["#8c4d18", "#d08a41", "#a35f22", "#e0a45c", "#ef7a1f", "#6d3910"][i % 6 === 4 && i % 5 ? 1 : i % 6]; g.beginPath(); g.ellipse(Math.random() * 1024, Math.random() * 1024, 2 + Math.random() * 9, 2 + Math.random() * 5, Math.random() * 3, 0, T); g.fill(); }
    });
    crumb.wrapS = crumb.wrapT = THREE.RepeatWrapping; crumb.repeat.set(0.45, 0.45);
    const sponge = new THREE.MeshStandardMaterial({ map: crumb, bumpMap: crumb, bumpScale: 0.03, roughness: 0.95, envMapIntensity: 0.3 }), cream = glaze(0xfff6e4, { clearcoat: 0.35, clearcoatRoughness: 0.4, envMapIntensity: 0.32 });
    for (let k = 0; k < 3; k++) { wedge(3.2, 0.42, k * 0.62, sponge, 0.02); wedge(3.24, 0.1, k * 0.62 + 0.48, cream, 0.05); }
    wedge(3.3, 0.16, 1.76, cream, 0.09);
    const swirl = new THREE.Group(); swirl.position.set(0, 2.0, 0.75); cakeIn.add(swirl);
    for (let k = 0; k < 4; k++) add(swirl, new THREE.TorusGeometry(0.36 - k * 0.095, 0.17 - k * 0.018, 16, 36), cream, 0, k * 0.17).rotation.x = Math.PI / 2;
    const carrot = new THREE.Group(); carrot.position.set(0.02, 0.95, 0); carrot.rotation.set(0.35, 0, 0.35); swirl.add(carrot);
    add(carrot, new THREE.LatheGeometry([[0, -0.62], [0.05, -0.58], [0.1, -0.3], [0.17, 0.1], [0.2, 0.3], [0.15, 0.42], [0, 0.44]].map(p => new THREE.Vector2(...p)), 28), glaze(0xff7a14));
    for (const a of [-0.45, 0, 0.45]) { const l = add(carrot, new THREE.CapsuleGeometry(0.05, 0.34, 6, 12), glaze(0x3f9d3b), Math.sin(a) * 0.2, 0.62, 0); l.rotation.z = -a; }
  }

  // Little things that drift about: beans, croissant flakes, sprinkles
  const beanGeo = new THREE.SphereGeometry(1, 28, 20), p0 = beanGeo.attributes.position;
  for (let i = 0; i < p0.count; i++) { const x = p0.getX(i), y = p0.getY(i), z = p0.getZ(i), d = z - 0.1 * Math.sin(x * 3); p0.setXYZ(i, x, y > 0 ? y * 0.52 - 0.3 * Math.exp(-d * d / 0.014) * Math.sqrt(Math.max(0, 1 - x * x)) : y * 0.62, z * 0.74); }
  beanGeo.computeVertexNormals();
  const many = (geo, mat, n, colors) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.seed = Array.from({ length: n }, (_, j) => { if (colors) m.setColorAt(j, lin(colors[j % colors.length])); return [(j + 0.5) / n, Math.random(), Math.random(), Math.random()]; }); scene.add(m); return m; };
  const beans = many(beanGeo, glaze(0x5a2a14, { clearcoat: 0.5, clearcoatRoughness: 0.3 }), 16), flakes = many(new THREE.SphereGeometry(1, 7, 5), matte(0xe09a3c, { flatShading: true }), 34), sprinkles = many(new THREE.CapsuleGeometry(0.3, 1.1, 5, 10), glaze(0xffffff), 40, [0xffffff, 0xe8420f, 0xffd36b, 0xffb9cb, 0x5fc3a1]);
  const dummy = new THREE.Object3D();

  // Steam
  const sc = document.createElement("canvas"); sc.width = sc.height = 128;
  const sg = sc.getContext("2d"), rg = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, "rgba(255,255,255,.5)"); rg.addColorStop(0.5, "rgba(255,255,255,.18)"); rg.addColorStop(1, "rgba(255,255,255,0)"); sg.fillStyle = rg; sg.fillRect(0, 0, 128, 128);
  const puff = new THREE.CanvasTexture(sc), steam = Array.from({ length: 14 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0 })); scene.add(s); return s; });

  // Keyframes per scroll scene: [x (share of half width), y, scale, turn x, turn y, turn z]. Turns are in full circles.
  const seat = [0.05, -3.9, 1.36, 0.07, -0.05, 0.0], seatS = [0, -3.7, 0.95, 0.075, -0.05, 0];
  const wide = [
    [cup, 0, seat, [0.42, -2.0, 1.75, 0.13, 0.04, 0.0], [-0.74, 3.0, 0.72, 0.1, 0.9, 0.06], [0.84, 3.1, 0.7, 0.08, 1.12, -0.05], [0, -4.1, 1.4, 0.07, 0.95, 0]],
    [saucer, 0, seat, [0.42, -16, 1.75, 0.2, 0.04, 0.05], [-0.7, -13, 1, 0.1, 0.9, 0.06], [0.8, -13, 1, 0.08, 1.12, 0], [0, -4.1, 1.4, 0.07, 0.95, 0]],
    [jug, 1, [1.5, 6, 1, 0, 0, 0], [0.69, 3.0, 1.2, 0.02, 0, 0.17], [1.5, 7, 1, 0, 0, 0.05], [1.6, 6, 1, 0, 0, 0], [1.6, 5, 1, 0, 0, 0]],
    [croissant, 2, [-1.5, -5, 1, 0, 0.3, 0.2], [-1.34, -2.4, 1.2, 0, 0.5, 0.1], [-0.42, -0.9, 1.72, -0.03, 1.03, 0.05], [-1.32, 1.5, 1.3, 0, 1.4, 0.3], [-0.55, -2.1, 0.85, -0.02, 2.04, 0.06]],
    [cake, 3, [1.5, -5, 1, 0, 0, 0], [1.5, -7, 1, 0, 0.2, 0], [1.22, -2.6, 1.3, 0.05, 0.5, 0.05], [0.5, -0.9, 1.5, 0.07, 1.1, 0.0], [0.56, -2.3, 0.8, 0.07, 2.1, 0.0]]
  ];
  const phone = [
    [cup, 0, seatS, [-0.1, -3.4, 0.98, 0.13, 0.04, 0], [-0.55, 0.3, 0.42, 0.1, 0.9, 0.06], [0.6, 0.2, 0.42, 0.08, 1.12, -0.05], [0, -3.5, 0.92, 0.07, 0.95, 0]],
    [saucer, 0, seatS, [-0.1, -14, 0.98, 0.2, 0.04, 0.05], [-0.7, -13, 0.6, 0.1, 0.9, 0.06], [0.8, -13, 0.6, 0.08, 1.12, 0], [0, -3.5, 0.92, 0.07, 0.95, 0]],
    [jug, 1, [2.6, 2, 0.6, 0, 0, 0], [0.33, -0.55, 0.68, 0.02, 0, 0.17], [2.8, 3, 0.6, 0, 0, 0.05], [2.8, 3, 0.6, 0, 0, 0], [2.8, 3, 0.6, 0, 0, 0]],
    [croissant, 2, [-2.8, -4, 0.7, 0, 0.3, 0.2], [-1.85, -2.8, 0.8, 0, 0.5, 0.1], [0.04, -2.6, 1.02, -0.03, 1.03, 0.04], [-1.8, -1, 0.8, 0, 1.4, 0.3], [-0.5, -0.5, 0.46, -0.02, 2.04, 0.06]],
    [cake, 3, [2.8, -5, 0.7, 0, 0, 0], [2.8, -5, 0.7, 0, 0.2, 0], [1.55, -3, 0.8, 0.05, 0.5, 0.05], [0.02, -2.45, 0.9, 0.07, 1.1, 0], [0.55, -0.6, 0.42, 0.07, 2.1, 0]]
  ];
  const skies = ["#ffb9cb", "#ffd36b", "#a5dfca", "#c9b8f7", "#35121f"].map(c => new THREE.Color(c)), scenes = [...document.querySelectorAll(".scene")], end = scenes.length - 1;
  const clamp = v => Math.min(1, Math.max(0, v)), ease = u => u * u * (3 - 2 * u), hold = u => ease(clamp((u - 0.14) / 0.72));

  let W = 0, Ht = 0;
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || (w === W && h === Ht)) return;
    W = w; Ht = h; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 821 ? 2 : 1.6)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  };
  const place = () => Math.min(end, Math.max(0, -story.getBoundingClientRect().top / (scenes[2].offsetTop - scenes[1].offsetTop))); // how many scenes have scrolled past

  let drag = 0, vel = 0, down = false, lx = 0, mx = 0, my = 0, sx = 0, sy = 0, p = place();
  story.addEventListener("pointerdown", e => { if (!e.target.closest("a,button")) { down = true; vel = 0; lx = e.clientX; } });
  addEventListener("pointermove", e => {
    if (e.pointerType === "mouse") { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }
    if (down) { vel = (e.clientX - lx) * 0.009; drag += vel; lx = e.clientX; if (calm) draw(0); }
  });
  for (const t of ["pointerup", "pointercancel"]) addEventListener(t, () => { down = false; });

  let last = 0, time = 0;
  const now = new THREE.Color(), from = new THREE.Vector3(), to = new THREE.Vector3();
  const draw = dt => {
    size(); time += dt;
    const goal = place(); p = calm || !dt ? goal : p + (goal - p) * (1 - Math.exp(-dt * 7));
    if (!down) { drag += vel; vel *= 0.95; if (Math.abs(vel) < 0.01) drag += (Math.round(drag / T) * T - drag) * Math.min(1, dt * 1.6); }
    sx += (mx - sx) * 0.06; sy += (my - sy) * 0.06;
    const i = Math.min(end - 1, Math.floor(p)), u = p - i, k = hold(u), half = 24 * Math.tan(Math.PI / 12) * cam.aspect, small = W / Ht < 0.85 ? 0.6 : 1, enter = calm ? 1 : 1 - Math.pow(1 - clamp(time / 1.4), 4);
    now.copy(skies[i]).lerp(skies[i + 1], ease(i === end - 1 ? clamp((u - 0.45) / 0.1) : clamp((u - 0.32) / 0.36)));
    root.style.setProperty("--now", now.getStyle()); root.classList.toggle("night", p > end - 0.5);

    (small < 1 ? phone : wide).forEach(([o, n, ...keys]) => {
      const a = keys[i], b = keys[i + 1], v = a.map((q, j) => q + (b[j] - q) * k), f = 0.8 + n * 0.13;
      o.position.set(v[0] * half + sx * 0.6, v[1] + Math.sin(time * f + n * 2) * 0.12 - (1 - enter) * 8, n > 1 ? 2 : 0);
      o.scale.setScalar(v[2]);
      o.rotation.set(v[3] * T + Math.sin(time * 0.6 + n) * 0.03 + sy * 0.25, v[4] * T + sx * 0.7 + (n === 1 ? 0 : drag + Math.sin(time * 0.5 + n * 2) * 0.12) + (1 - enter) * 2, v[5] * T + Math.sin(time * 0.55 + n * 1.7) * 0.03);
      o.visible = Math.abs(v[1]) < 9.5 || i === 0;
    });

    // Milk: the picture on the coffee grows while it is being poured
    const pour = clamp((p - 0.6) / 0.4); art.scale.setScalar(0.12 + 0.88 * ease(pour)); art.material.opacity = clamp(pour * 4);
    milk.visible = p > 0.66 && p < 1.16;
    if (milk.visible) {
      jug.updateMatrixWorld(); cup.updateMatrixWorld(); lip.getWorldPosition(from); art.getWorldPosition(to);
      const reach = clamp((p - 0.66) / 0.1), gone = clamp((p - 1.06) / 0.1), at = q => new THREE.Vector3(from.x + (to.x - from.x) * (1 - (1 - q) ** 2.4), from.y + (to.y - from.y) * q ** 1.25, from.z + (to.z - from.z) * q);
      milk.geometry.dispose();
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map(q => at(gone + (reach - gone) * q))), 24, 1, 12), pp = g.attributes.position, nn = g.attributes.normal;
      for (let j = 0; j < pp.count; j++) { const q = Math.floor(j / 13) / 24, r = (0.19 - 0.09 * Math.min(1, q * 1.8) + 0.05 * Math.max(0, q - 0.85) * 6 + Math.sin(q * 14 - time * 11) * 0.009) * jug.scale.x; pp.setXYZ(j, pp.getX(j) + nn.getX(j) * (r - 1), pp.getY(j) + nn.getY(j) * (r - 1), pp.getZ(j) + nn.getZ(j) * (r - 1)); }
      milk.geometry = g;
    }

    const scatter = (m, on, o, spread, low, high, rise, sizeOf) => {
      m.visible = on > 0.01; if (!m.visible) return;
      m.seed.forEach((q, j) => {
        const f = (((q[1] + time * (0.03 + q[2] * 0.03) * rise + p * 0.3 * rise) % 1) + 1) % 1;
        dummy.position.set(o.position.x + (q[0] - 0.5) * spread * small + Math.sin(f * 6 + j) * 0.4, low + f * (high - low), q[3] * 5 - 2.5); dummy.rotation.set(time * (0.3 + q[2] * 0.5) + j, time * 0.4 + j * 2, j);
        dummy.scale.setScalar(on * sizeOf(q) * Math.min(1, Math.sin(Math.PI * f) * 4) * (small < 1 ? 0.72 : 1)); dummy.updateMatrix(); m.setMatrixAt(j, dummy.matrix);
      }); m.instanceMatrix.needsUpdate = true;
    };
    const near = (s, w = 1.7) => clamp((1 - Math.abs(p - s) * w) * 1.6), top = small < 1 ? 1.2 : 6.5;
    scatter(beans, Math.max(near(0, 1.1), near(end)), cup, 11, -6.5, small < 1 ? 0.6 : 0, 1, q => (0.2 + q[2] * 0.17) * enter);
    scatter(flakes, near(2), croissant, 10, -6.5, top, -1, q => 0.05 + q[2] * q[2] * 0.15);
    scatter(sprinkles, near(3), cake, 10, -6.5, top, -1, q => 0.13 + q[2] * 0.08);
    const warm = Math.max(1 - clamp(p / 0.5), clamp((p - end + 0.4) / 0.4)) * enter;
    steam.forEach((s, j) => {
      const f = (time * 0.12 + j / steam.length) % 1, a = j * 2.4, z = cup.scale.x;
      s.visible = warm > 0.01; s.position.set(cup.position.x + (Math.cos(a) * 0.6 + Math.sin(time * 0.8 + a + f * 5) * 0.35 * f) * z, cup.position.y + (0.7 + f * 2.1) * z, 0.5 * z); s.scale.setScalar((0.9 + f * 1.5) * z); s.material.opacity = Math.sin(Math.PI * f) * 0.6 * warm; s.material.rotation = a + time * 0.15;
    });
    renderer.render(scene, cam);
  };
  window.__draw = draw;

  let seen = true, raf = 0;
  const loop = t => { raf = 0; const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016; last = t; draw(dt); go(); };
  const go = () => { if (!raf && seen && !document.hidden && !calm && !window.__still) raf = requestAnimationFrame(loop); };
  new IntersectionObserver(e => { seen = e[0].isIntersecting; last = 0; go(); }).observe(story);
  document.addEventListener("visibilitychange", () => { last = 0; go(); });
  // With "reduce motion" on, nothing moves by itself: the scene only follows the scroll
  for (const n of ["resize", "scroll"]) addEventListener(n, () => { if (calm) requestAnimationFrame(() => draw(0)); }, { passive: true });
  canvas.addEventListener("webglcontextlost", () => story.classList.remove("live"));
  draw(0.016); story.classList.add("live"); go();
})();
