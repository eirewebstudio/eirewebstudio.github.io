// 3D cup of coffee in the hero. Drag to turn it. Falls back to the drawn cup if WebGL is missing.
(() => {
  const box = document.querySelector(".cupbox"), canvas = document.getElementById("cup3d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch (e) { return; }
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(37, 1, 0.1, 100);
  cam.position.set(0, 11.2, 9.4); cam.lookAt(0, 1.05, 0);

  const room = new THREE.Scene(); room.background = new THREE.Color(0xe7a5b6);
  const lamp = (color, power, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  lamp(0xffffff, 5, 7, 7, -7, 9, 1); lamp(0xfff0e0, 2, 3, 9, 9, 5, 4); lamp(0xffffff, 1.6, 12, 5, 0, 5, -10);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(room, 0.03).texture;

  const sun = new THREE.DirectionalLight(0xfff6ec, 0.95); sun.position.set(-5.5, 10, 2.5);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 7; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 25 });
  const fill = new THREE.DirectionalLight(0xffe3d6, 0.55); fill.position.set(2, 3, 9); scene.add(sun, fill);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ color: 0xa8294f, opacity: 0.36 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const glaze = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.15, envMapIntensity: 0.42, side: THREE.DoubleSide, ...o });
  const lathe = (pts, mat) => {
    const m = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(90), 96), mat);
    m.castShadow = m.receiveShadow = true; return m;
  };
  const set = new THREE.Group(); scene.add(set);
  set.add(lathe([[0.01, 0.06], [1.1, 0.05], [1.3, 0.08], [2.2, 0.24], [2.85, 0.44], [2.94, 0.49], [2.86, 0.53], [2.2, 0.36], [1.35, 0.21], [1.15, 0.17], [0.01, 0.17]], glaze(0xe2d3d6)));

  const cup = new THREE.Group(); cup.position.y = 0.14; set.add(cup);
  const orange = glaze(0xe03200, { envMapIntensity: 0.32 });
  cup.add(lathe([[0.01, 0.02], [0.8, 0.02], [0.98, 0.08], [1.36, 0.52], [1.62, 1.08], [1.76, 1.62], [1.79, 1.74]], orange));
  cup.add(lathe([[1.79, 1.74], [1.755, 1.79], [1.71, 1.74], [1.67, 1.55], [1.53, 1.05], [1.2, 0.5], [0.01, 0.3]], glaze(0xfff3ec)));
  const handle = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[1.45, 0.6], [2.05, 0.5], [2.5, 0.86], [2.42, 1.36], [1.95, 1.5], [1.66, 1.42]].map(p => new THREE.Vector3(p[0], p[1], 0))), 64, 0.15, 20), orange);
  handle.scale.z = 1.35; handle.castShadow = true; cup.add(handle);

  // Latte art
  const c = document.createElement("canvas"); c.width = c.height = 1024;
  const g = c.getContext("2d"), k = 1024 / 344;
  const crema = g.createRadialGradient(480, 470, 40, 512, 512, 512);
  crema.addColorStop(0, "#c67f45"); crema.addColorStop(0.68, "#a75d2a"); crema.addColorStop(0.93, "#7d4119"); crema.addColorStop(1, "#5d2b0f");
  g.fillStyle = crema; g.fillRect(0, 0, 1024, 1024);
  g.setTransform(k, 0, 0, k, -168 * k, -168 * k); g.lineCap = "round"; g.strokeStyle = "#fff0de"; g.shadowColor = "rgba(255,226,196,.8)"; g.shadowBlur = 9;
  g.lineWidth = 17; g.stroke(new Path2D("M340 210q-22-34-46-14t46 62q70-42 46-62t-46 14M250 252q22 62 90 66 68-4 90-66M224 296q34 70 116 74 82-4 116-74M222 350q42 66 118 70 76-4 118-70M246 408q38 46 94 48 56-2 94-48"));
  g.lineWidth = 8; g.stroke(new Path2D("M340 236v262"));
  const art = new THREE.CanvasTexture(c); art.encoding = THREE.sRGBEncoding; art.anisotropy = 8;
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(1.675, 96), new THREE.MeshPhysicalMaterial({ map: art, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.45 }));
  coffee.rotation.x = -Math.PI / 2; coffee.position.y = 1.58; coffee.receiveShadow = true; cup.add(coffee);

  // Coffee beans
  const bean = new THREE.SphereGeometry(1, 48, 32), p = bean.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = z - 0.1 * Math.sin(x * 3);
    p.setXYZ(i, x, (y > 0 ? y * 0.52 - 0.3 * Math.exp(-d * d / 0.012) * Math.sqrt(Math.max(0, 1 - x * x)) : y * 0.62), z * 0.74);
  }
  bean.computeVertexNormals();
  const roast = new THREE.MeshPhysicalMaterial({ color: 0x4b2110, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.35, envMapIntensity: 0.55 });
  const beans = [[-3.3, 0.7, 2.5, 0.33], [-3.2, 1.9, -1.9, 0.28], [3.35, 2.5, -1.9, 0.34], [3.55, 0.9, 2.05, 0.3], [-1.8, 2.3, -2.7, 0.24], [1.4, 0.75, 3.35, 0.34], [-1.6, 0.6, 3.5, 0.27], [2.2, 2.9, -2.6, 0.22]].map((b, i) => {
    const m = new THREE.Mesh(bean, roast); m.scale.setScalar(b[3]); m.castShadow = true; m.rotation.set(i * 1.3, i * 2.1, i * 0.7); scene.add(m);
    return { m, b, i };
  });
  for (const [x, z, r] of [[-1.95, 1.35, 0.5], [-2.25, 0.85, 2.1]]) {
    const m = new THREE.Mesh(bean, roast); m.scale.setScalar(0.24); m.position.set(x, 0.55, z); m.rotation.set(0.25, r, 0.2); m.castShadow = true; set.add(m);
  }

  // Steam
  const sc = document.createElement("canvas"); sc.width = sc.height = 128;
  const sg = sc.getContext("2d"), rg = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, "rgba(255,255,255,.55)"); rg.addColorStop(0.5, "rgba(255,255,255,.2)"); rg.addColorStop(1, "rgba(255,255,255,0)");
  sg.fillStyle = rg; sg.fillRect(0, 0, 128, 128);
  const puff = new THREE.CanvasTexture(sc), steam = [];
  for (let i = 0; i < 16; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0 })); scene.add(s); steam.push(s);
  }

  let W = 0, H = 0;
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || (w === W && h === H)) return;
    W = w; H = h; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  };
  let drag = 0, vel = 0, down = false, lx = 0, mx = 0, my = 0, sx = 0, sy = 0;
  canvas.addEventListener("pointerdown", e => { down = true; lx = e.clientX; canvas.setPointerCapture(e.pointerId); });
  addEventListener("pointermove", e => {
    if (e.pointerType === "mouse") { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }
    if (down) { vel = (e.clientX - lx) * 0.009; drag += vel; lx = e.clientX; if (calm) draw(0); }
  });
  for (const t of ["pointerup", "pointercancel"]) addEventListener(t, () => { down = false; });

  let last = 0, time = 0;
  const draw = dt => {
    size(); time += dt;
    if (!down) { drag += vel; vel *= 0.95; }
    sx += (mx - sx) * 0.06; sy += (my - sy) * 0.06;
    const e = calm ? 1 : 1 - Math.pow(1 - Math.min(1, time / 1.3), 4);
    set.rotation.set(sy * 0.16, -0.62 + Math.sin(time * 0.45) * 0.2 + sx * 0.5 + drag + (1 - e) * -2.4, -sx * 0.1);
    beans.forEach(({ m, b, i }) => {
      const f = calm ? 1 : Math.min(1, Math.max(0, time - 0.12 * i) / 0.9), fall = Math.pow(1 - f, 2) * 9;
      m.position.set(b[0] + sx * b[1] * 0.35, b[1] + fall + Math.sin(time * 0.9 + i * 1.7) * 0.16, b[2]);
      m.rotation.x = i * 1.3 + time * (0.16 + i * 0.02); m.rotation.y = i * 2.1 + time * 0.22;
    });
    steam.forEach((s, i) => {
      const u = (time * 0.13 + i / steam.length) % 1, a = i * 2.4;
      s.position.set(Math.cos(a) * 0.62 + Math.sin(time * 0.8 + a + u * 5) * 0.3 * u, 1.9 + u * 2.3, Math.sin(a) * 0.62 - u * 0.9);
      s.scale.setScalar(0.8 + u * 1.9); s.material.opacity = Math.sin(Math.PI * u) * 0.62 * e; s.material.rotation = a + time * 0.15;
    });
    renderer.render(scene, cam);
  };
  window.__draw = draw;

  let seen = true, raf = 0;
  const loop = now => { raf = 0; const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now; draw(dt); go(); };
  const go = () => { if (!raf && seen && !document.hidden && !calm && !window.__still) raf = requestAnimationFrame(loop); };
  new IntersectionObserver(e => { seen = e[0].isIntersecting; last = 0; go(); }).observe(canvas);
  document.addEventListener("visibilitychange", () => { last = 0; go(); });
  addEventListener("resize", () => { if (calm) draw(0); });
  canvas.addEventListener("webglcontextlost", () => box.classList.remove("live"));
  draw(calm ? 2 : 0.016); box.classList.add("live"); go();
})();
