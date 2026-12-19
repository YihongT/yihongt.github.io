(() => {
  const get = (id) => document.getElementById(id);
  const groups = ["Workers", "Students", "Retirees"],
    colors = ["#1248ff", "#f14b24", "#850dbe"];
  const preview = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(
    new URLSearchParams(location.search).get("time"),
  );
  let filter = 0,
    t = preview ? Number(preview[1]) + Number(preview[2]) / 60 : 8.25,
    speed = 1,
    playing =
      !preview && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let seed = 173;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const view = get("view"),
    model = get("model");
  const active = (g) => !filter || g === filter - 1;
  const atMinute = (segments, minutes) =>
    segments.findLast((s) => s.start <= minutes) ??
    segments[segments.length - 1];
  function counts(minutes) {
    const a = { H: 0, W: 0, S: 0, O: 0, T: 0 };
    for (const { g, segments } of population)
      if (active(g)) a[atMinute(segments, minutes).activity]++;
    return Object.values(a);
  }
  const names = ["Home", "Work", "School", "Others", "Travel"];
  function report() {
    const h = Math.floor(t),
      min = Math.floor(60 * t + 1e-8);
    const z = (n) => String(n).padStart(2, "0");
    const time = z(h) + ":" + z(min % 60);
    get("time").textContent = time;
    get("hour").value = min;
    get("hour").setAttribute("aria-valuetext", time);
    const c = counts(min);
    get("moving").textContent =
      c[4] + " of " + c.reduce((a, b) => a + b) + " traveling";
    get("stats").innerHTML = names
      .map((n, i) => "<span><b>" + c[i] + "</b>" + n + "</span>")
      .join("");
    get("play").textContent = playing ? "Pause" : "Play";
  }
  let draw = () => {};
  get("play").onclick = () => {
    playing = !playing;
    report();
  };
  get("hour").oninput = (e) => {
    playing = false;
    t = +e.target.value / 60;
    report();
    draw();
  };
  get("speed").onclick = (e) => {
    speed = speed === 4 ? 0.25 : speed * 2;
    e.target.textContent = speed + "×";
  };
  const tabs = [...get("profiles").children];
  tabs.forEach(
    (tab, i) =>
      (tab.onclick = () => {
        filter = i;
        tabs.forEach((b, j) => b.setAttribute("aria-pressed", i === j));
        [...get("key").children].forEach((el, k) => (el.hidden = !active(k)));
        report();
        draw();
      }),
  );
  tabs[0].click();
  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(
    model,
  );
  let last = performance.now(),
    minute = -1;
  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    if (dt < 0.032) {
      requestAnimationFrame(tick);
      return;
    }
    last = now;
    if (visible && playing && !document.hidden) {
      t = (t + (dt * speed) / 4) % 24;
      if (Math.floor(t * 60 + 1e-8) !== minute) {
        minute = Math.floor(t * 60 + 1e-8);
        report();
      }
      draw();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  const T = window.THREE;
  if (!T || !view.getContext("webgl2", { antialias: true, alpha: true })) {
    model.classList.add("offline");
    return;
  }
  const renderer = new T.WebGLRenderer({
    canvas: view,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const world = new T.Scene(),
    cam = new T.OrthographicCamera(-70, 70, 40, -40, 0.1, 500);
  const sky = new T.HemisphereLight(0xfffcfa, 0xb8d5ff, 1.75);
  const sun = new T.DirectionalLight(0xfff1db, 2.15);
  sun.position.set(-44, 85, 38);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -62,
    right: 62,
    top: 60,
    bottom: -60,
    near: 1,
    far: 200,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.045;
  world.add(sky, sun);
  const temp = new T.Object3D(),
    col = new T.Color();
  const geo = [
    new T.BoxGeometry(),
    new T.CylinderGeometry(0.5, 0.5, 1, 10),
    new T.SphereGeometry(0.5, 9, 7),
    new T.CylinderGeometry(0, 0.7, 1, 4),
  ];
  const batches = [[], [], [], [], [], []];
  let lightSeed = 703;
  const variation = () =>
    (lightSeed = (Math.imul(1664525, lightSeed) + 1013904223) >>> 0) /
    4294967296;
  const panes = [],
    pools = [],
    halos = [];
  const warm = [0xffbe63, 0xffe39c, 0xfff0ce, 0xffcf82];
  function pane(x, y, z, w, d, glass, district) {
    const office = district === "office";
    const palette = office ? [0xb4e3ff, 0xfff3cf, 0xc8e8ff, 0xffdc9b] : warm;
    const tint = palette[Math.floor(variation() * palette.length)];
    const chance = glass ? variation() : rand();
    const off =
      district === "school"
        ? 18 + variation() * 2
        : office
          ? 18 + variation() * 5
          : district === "market"
            ? 21 + variation() * 3
            : 21 + variation() * 4.5;
    panes.push({
      base: new T.Color(glass ? 0x6597bf : 0x456784),
      lit: new T.Color(tint),
      off,
      on: 5 + variation() * 2.4,
      enabled: chance < (district === "school" ? 0.22 : office ? 0.48 : 0.69),
      always: variation() < (office ? 0.1 : 0.07),
    });
    part(4, x, y, z, w, glass ? 0.54 : 0.55, d, 0xffffff);
  }
  function lamp(x, z, dx, dz, bridge = false) {
    const h = bridge ? 1.92 : 2.52;
    const headX = x + dx * 0.45,
      headZ = z + dz * 0.45;
    part(1, x, h / 2, z, 0.105, h, 0.105, 0x455974);
    box(
      x + dx * 0.23,
      h,
      z,
      0.13 + 0.52 * Math.abs(dx),
      0.11,
      0.13 + 0.52 * Math.abs(dz),
      0x3b516b,
    );
    const color = bridge ? 0xffdea4 : 0xffb965;
    part(5, headX, h - 0.13, headZ, 0.34, 0.23, 0.34, 0xfff2c1);
    halos.push([headX, h - 0.13, headZ, 3.3, 3.3, color]);
    pools.push([
      headX + dx * 0.38,
      0.059,
      headZ + dz * 0.38,
      bridge ? 3.5 : 6.3,
      bridge ? 4.4 : 6.3,
      color,
    ]);
    if (bridge) pools.push([x - dx * 0.65, -0.66, z, 1.45, 3.4, 0xffcc7c]);
  }
  function part(type, x, y, z, w, h, d, c, angle = 0) {
    temp.position.set(x, y, z);
    temp.rotation.set(0, angle, 0);
    temp.scale.set(w, h, d);
    temp.updateMatrix();
    batches[type].push([temp.matrix.clone(), c]);
  }
  const box = (...v) => part(0, ...v);

  const tree = (x, z, r = 0.8) => {
    part(1, x, 1, z, 0.24, 1.8, 0.24, 0x927158);
    part(
      2,
      x,
      1.8 + r * 0.25,
      z,
      1.7 * r,
      2.25 * r,
      1.7 * r,
      pick([0x338e78, 0x69b791, 0x499f88, 0x8fc583]),
    );
  };
  const xs = Array.from({ length: 9 }, (_, i) => i * 12 - 48),
    zs = [-29, -17, -5, 7, 21, 33];
  const bridges = [-24, 36],
    riverZ = 14;
  box(0, -1.7, 1, 102, 1.6, 70, 0x82a4bc);
  box(0, -0.9, riverZ, 101.8, 0.38, 12, 0x389fbe);
  for (let i = 0; i < 125; i++)
    box(
      rand() * 100 - 50,
      -0.694,
      rand() * 10.7 + 8.65,
      rand() * 1.5 + 0.2,
      0.025,
      0.065,
      0xafedf4,
    );
  for (const [z, d] of [
    [-12.75, 42.5],
    [27.65, 16.3],
  ]) {
    box(0, -0.65, z, 101.9, 1.1, d, 0xbbbcbb);
    box(0, -0.1, z, 99.5, 0.2, d - 0.2, 0x778898);
  }
  for (const z of zs)
    for (let x = -47; x < 48; x += 2)
      if (Math.abs(x % 12) > 1) box(x, 0.016, z, 0.9, 0.025, 0.09, 0xfff8d1);
  for (const x of xs) {
    const bridge = bridges.includes(x);
    if (bridge) {
      box(x, -0.18, 14, 3.15, 0.36, 12, 0x8095ad);
      for (const s of [-1, 1]) {
        box(x + s * 1.53, 0.24, 14, 0.14, 0.58, 12, 0xffeee1);
        for (const z of [10, 18])
          box(x + s * 1.53, -0.7, z, 0.45, 1.5, 0.52, 0x9daab9);
      }
    }
    for (let z = -28; z < 33; z += 2)
      if (
        (Math.abs(z - riverZ) > 6 || bridge) &&
        !zs.some((k) => Math.abs(z - k) < 1.4)
      )
        box(x, 0.018, z, 0.09, 0.03, 0.92, 0xfbf6e5);
    for (const z of zs)
      if (Math.abs(x) < 48)
        for (let q = -0.8; q < 1; q += 0.4)
          box(x + 1.6, 0.026, z + q, 0.55, 0.03, 0.18, 0xf2f5f4);
    for (const z of [-23, -11, 1, 27]) {
      if (z === -23 && x <= -12) continue;
      const side = x > 0 ? -1 : 1;
      lamp(x + side * 1.24, z, -side, 0);
    }
    if (bridge)
      for (const side of [-1, 1])
        for (const z of [9.9, 18.1]) lamp(x + side * 1.48, z, -side, 0, true);
  }
  for (const z of zs)
    for (let x = -42; x <= 42; x += 12) {
      const side = z === 33 || z === 7 ? -1 : 1;
      const offset = x === -18 && z === 7 ? -3.04 : 0;
      lamp(x + offset, z + side * 1.27, 0, -side);
    }
  const homes = [],
    work = [],
    schools = [],
    other = [];
  function tower(x, z, w, h, d, c, glass, district = "home") {
    box(x, 0.26 + h / 2, z, w, h, d, c);
    const front = glass ? 0x6597bf : 0x456784;
    for (let i = 1.1; i < h - 0.32; i += 1.28) {
      if (glass) box(x, i, z, w + 0.05, 0.68, d + 0.05, front);
      for (const side of [-1, 1]) {
        for (let j = -w / 2 + 0.6; j < w / 2 - 0.2; j += 1.15) {
          pane(
            x + j,
            i,
            z + side * (d / 2 + (glass ? 0.04 : 0)),
            glass ? 0.83 : 0.56,
            0.065,
            glass,
            district,
          );
        }
        for (let j = -d / 2 + 0.6; j < d / 2 - 0.2; j += 1.15) {
          pane(
            x + side * (w / 2 + (glass ? 0.04 : 0)),
            i,
            z + j,
            0.065,
            glass ? 0.83 : 0.56,
            glass,
            district,
          );
        }
      }
    }
    box(x, h + 0.31, z, w + 0.19, 0.19, d + 0.19, 0xfffcf6);
    box(x - 0.34, h + 0.64, z - 0.25, w * 0.4, 0.55, d * 0.38, 0xc7d5e5);
    if (h > 10) part(1, x, h + 1.8, z, 0.1, 2.8, 0.1, 0x566180);
  }
  const mtl = buildMontreal({
    T,
    world,
    box,
    part,
    batches,
    temp,
    tree,
    pane,
    tower,
    rand,
    pick,
    lamp,
  });
  for (let i = 0; i < 8; i++)
    for (const j of [0, 1, 2, 4]) {
      const x = xs[i] + 6,
        z = zs[j] + 6;
      if (j === 0 && (i === 1 || i === 2)) continue;
      const park = (j === 4 && (i === 3 || i === 5)) || (j === 1 && i === 6);
      const university = j === 0 && i === 4,
        market = j === 4 && i === 0;
      const campus = university || (j === 1 && (i === 1 || i === 5));
      const mill = j === 2 && i === 0,
        parkRide = j === 4 && i === 6;
      const cbd =
        mill ||
        (j === 1 && i >= 2 && i <= 4) ||
        (j === 0 && (i === 3 || i === 5));
      const shop =
        market ||
        parkRide ||
        (j === 2 && (i === 2 || i === 4 || i === 5)) ||
        (j === 1 && i === 7);
      const list = campus ? schools : park || shop ? other : cbd ? work : homes;
      const special =
        (j === 0 && (i === 0 || i === 7)) ||
        (j === 2 && i === 3) ||
        (j === 4 && i === 4);
      if ((j === 1 && i === 0) || (j === 2 && i === 1)) {
        box(x, 0.19, z, 9.6, 0.38, 9.6, 0x8eb774);
        box(x, 0.42, z, 1.5, 0.1, 9.6, 0xf1dcb8);
        box(x, 0.42, z, 9.5, 0.1, 1.21, 0xf1dcb8);
        for (const side of [-1, 1])
          for (const dz of [-3.7, -1.47, 1.47, 3.7])
            tree(x + side * 3.65, z + dz, 0.74);
        if (i === 1) {
          for (const side of [-1, 1]) {
            box(x + side * 2.7, 0.68, z + 4.22, 3.8, 0.72, 0.45, 0xa59786);
            for (const a of [1.18, 2.71])
              box(x + side * a, 1.49, z + 4.22, 0.57, 2.35, 0.63, 0xc6bca8);
            box(x + side * 1.94, 2.62, z + 4.22, 2.5, 0.29, 0.82, 0xf2e5d3);
          }
        } else {
          for (let i = 0; i < 8; i++)
            box(x, 0.49, z - 4.17 + i * 0.39, 3.74, 0.18, 0.3, 0xdcccb2);
        }
        continue;
      }
      if (!special) list.push([x, z, park]);
      box(x, 0.13, z, 9.45, 0.26, 9.45, 0xe7e3d9);
      if (university) mtl.udem(x, z);
      else if (market) mtl.atwater(x, z);
      else if (mill) mtl.mill(x, z);
      else if (parkRide) mtl.laRonde(x, z);
      else if (j === 1 && i === 2) mtl.germain(x, z - 1.05);
      else if (j === 2 && i === 2) mtl.palais(x, z);
      else if (j === 0 && i === 3) mtl.downtown(x, z, 2);
      else if (j === 0 && i === 0) mtl.oratory(x, z);
      else if (j === 0 && i === 7) mtl.stadium(x, z);
      else if (j === 0 && i === 5) mtl.mila(x, z);
      else if (j === 1 && i === 1) mtl.campus(x, z);
      else if (j === 2 && i === 3) mtl.notreDame(x, z);
      else if (j === 2 && i >= 2 && i <= 5) mtl.oldPort(x, z, i === 5);
      else if (j === 4 && i === 4) mtl.dome(x, z);
      else if (j === 4 && (i === 1 || i === 2)) mtl.habitat(x, z);
      else if (j === 1 && cbd) mtl.downtown(x, z, i);
      else if (park) {
        box(x, 0.28, z, 8.7, 0.13, 8.7, 0x96d5a5);
        for (let k = 0; k < 16; k++) {
          const angle = ((k + 0.5 + rand() * 0.22) * Math.PI) / 8;
          const radius = 3.58 + rand() * 0.35;
          tree(
            x + Math.sin(angle) * radius,
            z + Math.cos(angle) * radius,
            rand() * 0.32 + 0.55,
          );
        }
        for (let k = 0; k < 36; k++) {
          const angle = (k * Math.PI) / 18;
          box(
            x + 2.58 * Math.sin(angle),
            0.365,
            z + 2.58 * Math.cos(angle),
            0.53,
            0.04,
            0.7,
            0xefe0ba,
            angle,
          );
        }
        part(1, x, 0.42, z, 3.5, 0.22, 3.5, 0x66bce0);
      } else if (campus) {
        tower(x, z - 2, 7.8, 3.6, 3, 0xf6b396, false, "school");
        box(x, 0.32, z + 1.85, 6.5, 0.1, 3.5, 0x62b298);
        for (let k of [-1.6, 0, 1.6])
          box(x, 0.385, z + 1.85 + k, 6.25, 0.03, 0.09, 0xffffff);
        box(x, 0.39, z + 1.85, 0.1, 0.03, 3.25, 0xffffff);
        box(x, 1.86, z - 0.55, 1.8, 3.2, 1.6, 0xffe9c4);
        part(3, x, 4.19, z - 0.55, 2, 2, 2, 0xc25544, Math.PI / 4);
      } else if (cbd) {
        const h = rand() * 9 + 6 + (j === 0 ? 2 : 0);
        tower(
          x - 1.25,
          z - 1,
          4.65,
          h,
          5.3,
          pick([0xc3dbed, 0x91b4da, 0xa9c5d7]),
          true,
          "office",
        );
        tower(x + 2.65, z + 1.1, 2.55, h * 0.6, 4, 0xeef5fa, false, "office");
        tower(x - 1.5, z + 2.9, 4.7, 2.15, 1.7, 0xa1b7d2, false, "office");
      } else if (shop) {
        for (let k of [-2, 2]) {
          tower(x, z + k, 7.6, 2.6, 2.7, 0xeac5aa, false, "market");
          for (let q = 0; q < 12; q++)
            box(
              x - 3.3 + q * 0.6,
              1.85,
              z + k + 1.65,
              0.6,
              0.17,
              0.85,
              q % 2 ? 0xfffaf2 : 0xf1714f,
            );
        }
      } else mtl.triplex(x, z);
      for (const s of [-1, 1]) {
        tree(x + 4.05 * s, z + 3.98, 0.72);
        tree(x - 4.08 * s, z - 3.95, 0.71);
      }
    }
  const updateAttractions = mtl.waterfront();
  const metro = montrealMetro(T, model, put, colors);
  world.add(metro.scene);
  let underground = false,
    closeRail = false;
  for (const [name, x, z] of metro.stations) {
    const az = zs.reduce((a, b) => (Math.abs(a - z) < Math.abs(b - z) ? a : b));
    const ax = x + 1.53;
    box(ax, 1.1, az + 1.38, 0.14, 2.31, 0.14, 0x253c4e);
    box(ax, 2.28, az + 1.38, 1.13, 1.13, 0.19, 0x036bb2);
    box(ax, 2.38, az + 1.49, 0.16, 0.52, 0.05, 0xffffff);
    box(ax, 2.16, az + 1.5, 0.49, 0.16, 0.05, 0xffffff);
  }
  const facade = new T.MeshStandardMaterial({ roughness: 1 }),
    windows = new T.MeshBasicMaterial(),
    bulbs = new T.MeshBasicMaterial();
  let windowMesh;
  batches.forEach((batch, k) => {
    const mesh = new T.InstancedMesh(
      geo[k >= 4 ? 0 : k],
      k === 4 ? windows : k === 5 ? bulbs : facade,
      batch.length,
    );
    batch.forEach(([matrix, c], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, col.set(c));
    });
    if (k === 4) windowMesh = mesh;
    mesh.castShadow = k < 4;
    mesh.receiveShadow = k < 4;
    world.add(mesh);
  });
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = glowCanvas.height = 128;
  const ctx = glowCanvas.getContext("2d");
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, a] of [
    [0, 1],
    [0.18, 0.72],
    [0.4, 0.38],
    [0.72, 0.105],
    [1, 0],
  ])
    gradient.addColorStop(at, "rgba(255,255,255," + a + ")");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const glowTexture = new T.CanvasTexture(glowCanvas);
  function glowLayer(points) {
    const mesh = new T.InstancedMesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({
        map: glowTexture,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
      points.length,
    );
    mesh.frustumCulled = false;
    world.add(mesh);
    points.forEach((p, i) => mesh.setColorAt(i, col.set(p[5])));
    return mesh;
  }
  const poolsMesh = glowLayer(pools),
    halosMesh = glowLayer(halos);
  function placeLights(mesh, points, facing) {
    points.forEach(([x, y, z, w, d], i) => {
      temp.position.set(x, y, z);
      temp.scale.set(w, d, 1);
      if (facing) temp.quaternion.copy(cam.quaternion);
      else temp.rotation.set(-Math.PI / 2, 0, 0);
      temp.updateMatrix();
      mesh.setMatrixAt(i, temp.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  placeLights(poolsMesh, pools, false);
  let lastMinute = -1;
  const duskSky = new T.Color(0x729bfa),
    daySky = new T.Color(0xfffcfa);
  const duskSun = new T.Color(0x839fff),
    daySun = new T.Color(0xfff1db);
  function illuminate(day) {
    const minute = Math.floor(t * 60 + 1e-8);
    if (minute === lastMinute) return;
    lastMinute = minute;
    sky.intensity = 0.39 + 1.45 * day;
    sun.intensity = 0.17 + 1.93 * day;
    sky.color.lerpColors(duskSky, daySky, day);
    sun.color.lerpColors(duskSun, daySun, day);
    const night = 1 - day;
    const lamps = T.MathUtils.smoothstep(night, 0.08, 0.92);
    bulbs.color.setScalar(0.25 + 0.75 * lamps);
    poolsMesh.material.opacity = 0.52 * lamps;
    halosMesh.material.opacity = 0.5 * lamps;
    poolsMesh.visible = halosMesh.visible = lamps > 0;
    const hour = t < 4 ? t + 24 : t;
    panes.forEach(({ base, lit, off, on, enabled, always }, i) => {
      const occupied =
        hour < 12
          ? T.MathUtils.smoothstep(hour, on - 0.25, on + 0.25)
          : 1 - T.MathUtils.smoothstep(hour, off - 0.3, off + 0.3);
      const strength = always ? 1 : enabled ? occupied : 0;
      col
        .copy(base)
        .multiplyScalar(0.09 + 0.9 * day)
        .lerp(lit, lamps * strength);
      windowMesh.setColorAt(i, col);
    });
    windowMesh.instanceColor.needsUpdate = true;
    model.style.setProperty("--night", night);
    model.classList.toggle("after-dark", night > 0.58);
  }
  const places = [
    ["Mont Royal", -26, 13, -23, 6, 0.45],
    ["McGill", -30, 13.7, -11.45, 5.97, 0.07, 0.33, 1.116],
    ["Mila", 18, 8, -23, 4, 0.28],
    ["Notre-Dame", -6, 12.7, 1, 5.6, 0.18],
    ["Oratoire Saint-Joseph", -42, 14.8, -23, 6, 0.3],
    ["Vieux-Port", 8, 14.9, 10, 6, -0.25],
    ["Biosphère", 5, 12, 27, 5, 0.22],
    ["Pont Jacques-Cartier", 36, 7.5, 14, 3, 0.98],
    ["Habitat 67", -23, 9, 27, 4, 0.38],
    ["Stade olympique", 42, 16.9, -23, 6, -0.48],
    ["Centre-ville", -10, 24.5, -11, 10, 0.53, 0.45, 0.7],
    ["Le Germain", -18, 17.55, -12.05, 8.2, -0.24, 0.563, 0.983],
    ["Palais des congrès", -18, 5.6, 1, 2.65, 0.24, 0.425, 1.53],
    ["La Ronde", 30, 10.85, 27, 4.5, 0.115, 0.48, 1.345],
    ["Farine Five Roses", -42, 9.6, 1, 4.5, 0.28, 0.34, 1.24],
    ["UdeM", 6, 17.3, -23, 8.05, -2.91, 0.382, 0.88],
    ["Marché Atwater", -42, 10.2, 27, 4.6, 0.27, 0.39, 1.35],
    ["L’Anneau", 6, 6.1, -7, 3.74, 0.365, 0.71, 2.3],
    ["REM · Champlain", -24, 11, 14, 4.3, -1.285, 0.51, 1.09],
  ];
  const explore = get("landmark");
  const overviewLabels = new Set([
    "McGill",
    "Mila",
    "UdeM",
    "Notre-Dame",
    "Vieux-Port",
    "Oratoire Saint-Joseph",
    "Le Germain",
    "La Ronde",
  ]);
  const labels = places.map(([text, x, y, z], i) => {
    explore.add(new Option(text, i + 1));
    const el = document.createElement("button");
    el.textContent = text;
    el.onclick = () => {
      explore.value = i + 1;
      explore.onchange();
    };
    get("labels").append(el);
    return [el, new T.Vector3(x, y, z)];
  });
  const defaults = [0, 7.25, 2, 0.314, 0.555, 1];
  let [cx, cy, cz, yaw, tilt, zoom] = defaults;
  let anim;
  function camera() {
    const aspect = model.clientWidth / model.clientHeight;
    const w =
      (102 * Math.abs(Math.cos(yaw)) + 70 * Math.abs(Math.sin(yaw))) * 1.026;
    const h =
      (70 * Math.abs(Math.cos(yaw)) + 102 * Math.abs(Math.sin(yaw))) *
        Math.sin(tilt) +
      16;
    const width =
      underground && !closeRail
        ? Math.max(w * 1.06, (h + 44) * aspect) / zoom
        : Math.max(w, h * aspect) / zoom;
    Object.assign(cam, {
      left: -width / 2,
      right: width / 2,
      top: width / 2 / aspect,
      bottom: -width / 2 / aspect,
    });
    cam.position.set(
      cx + Math.sin(yaw) * 160,
      cy + 160 * Math.tan(tilt),
      cz + Math.cos(yaw) * 160,
    );
    cam.lookAt(cx, cy, cz);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    placeLights(halosMesh, halos, true);
    if (underground) metro.project(cam, closeRail);
    const used = [];
    labels.forEach(([el, pos], i) => {
      const p = pos.clone().project(cam);
      const a = ((p.x + 1) * model.clientWidth) / 2,
        b = ((1 - p.y) * model.clientHeight) / 2;
      const half = el.textContent.length * 3.2 + 12;
      el.hidden =
        !!+explore.value ||
        model.clientWidth < 640 ||
        underground ||
        !overviewLabels.has(el.textContent) ||
        a < half ||
        a > model.clientWidth - half ||
        b < 28 ||
        b > model.clientHeight - 50 ||
        (b < 88 && (a < 254 || a > model.clientWidth - 154)) ||
        used.some(
          ([x, y, r]) => Math.abs(a - x) < half + r && Math.abs(b - y) < 31,
        );
      if (!el.hidden) used.push([a, b, half]);
      el.style.left = a + "px";
      el.style.top = b + "px";
    });
    draw();
  }
  function focusPlace() {
    cancelAnimationFrame(anim);
    const [name, x, , z, height, angle, pitch = 0.45, scale = 1] =
      places[+explore.value - 1] ?? [];
    const start = [cx, cy, cz, yaw, tilt, zoom],
      end = name
        ? [
            x,
            height,
            z,
            angle,
            pitch,
            Math.min(7, (model.clientWidth < 640 ? 5 : 3.26) * scale),
          ]
        : defaults;
    const begin = performance.now(),
      reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function move(now) {
      const q = reduce ? 1 : Math.min(1, (now - begin) / 670),
        f = q * q * (3 - 2 * q);
      [cx, cy, cz, yaw, tilt, zoom] = start.map((v, k) => v + (end[k] - v) * f);
      camera();
      if (q < 1) anim = requestAnimationFrame(move);
    }
    move(begin);
  }
  explore.onchange = focusPlace;
  const railCamera = [0, -7, 1, 0.117, 0.323, 1],
    tunnels = [0, 1 - metro.depth, 1, 0.075, 0.88, 1.14];
  const railFocus = get("rail-focus");
  function setTracks(close) {
    closeRail = close;
    railFocus.textContent = close ? "Show city above" : "View tracks";
    railFocus.setAttribute("aria-pressed", close);
    [cx, cy, cz, yaw, tilt, zoom] = close ? tunnels : railCamera;
    camera();
  }
  railFocus.onclick = () => setTracks(!closeRail);
  let savedCity = defaults,
    savedSpeed = 1;
  function setLayer(show) {
    if (show === underground) return;
    cancelAnimationFrame(anim);
    underground = show;
    metro.scene.visible = show;
    closeRail = false;
    railFocus.textContent = "View tracks";
    railFocus.setAttribute("aria-pressed", false);
    model.classList.toggle("rail", show);
    get("surface").setAttribute("aria-pressed", !show);
    get("metro").setAttribute("aria-pressed", show);
    if (show) {
      savedCity = [cx, cy, cz, yaw, tilt, zoom];
      savedSpeed = speed;
      speed = 0.25;
    } else speed = savedSpeed;
    get("speed").textContent = speed + "×";
    [cx, cy, cz, yaw, tilt, zoom] = show ? railCamera : savedCity;
    camera();
  }
  get("surface").onclick = () => setLayer(false);
  get("metro").onclick = () => setLayer(true);
  get("layers").hidden = false;

  function entrance([cx, cz, park], activity) {
    const side = pick([-1, 1]),
      offset = rand() - 0.5;
    const cross = cx + 6 * pick([-1, 1]);
    let x = cx + offset * 5,
      z = cz + side * 2.7;
    if (activity === "H") x = cx + (offset < 0 ? -2 : 2) + offset;
    if (activity === "S") z = cz - 2.9;
    if (activity === "W") {
      x = cx - 1.35 + offset * 3;
      z = side < 0 ? cz - 2.95 : cz + 2.65;
    }
    if (activity === "O") z = cz + side * 2.6;
    if (park) {
      const radius = 2.58 + offset * 0.37;
      const theta = (side < 0 ? Math.PI : 0) + offset * 0.37;
      const walk = (f) => {
        const a = theta + 2 * Math.PI * f;
        return [
          cx + radius * Math.sin(a),
          cz + radius * Math.cos(a),
          Math.PI / 2 + a,
        ];
      };
      [x, z] = walk(0);
      return { x, z, cross, road: cz + (z > cz ? 6 : -6), walk };
    }
    return { x, z, cross, road: cz + (activity === "S" ? -6 : side * 6) };
  }
  function route(from, to, motor) {
    const { x, z, road: b, cross: a } = from;
    const { x: u, z: v, road: d, cross: c } = to;
    const points = [
      [x, z],
      [x, b],
    ];
    if (b !== d) {
      if (Math.min(b, d) < riverZ && Math.max(b, d) > riverZ) {
        const via = bridges.reduce((best, k) =>
          Math.abs(k - (x + u) / 2) < Math.abs(best - (x + u) / 2) ? k : best,
        );
        points.push([via, b], [via, d]);
      } else {
        const via =
          Math.abs(a - x) + Math.abs(a - u) < Math.abs(c - x) + Math.abs(c - u)
            ? a
            : c;
        points.push([via, b], [via, d]);
      }
    }
    points.push([u, d], [u, v]);
    const lane = motor ? 0.45 : 0.98;
    for (let i = 1; i < points.length - 2; i++) {
      const p = points[i],
        q = points[i + 1];
      const dx = Math.sign(q[0] - p[0]),
        dz = Math.sign(q[1] - p[1]);
      if (i % 2 === 1) {
        p[1] += dx * lane;
        q[1] += dx * lane;
      } else {
        p[0] -= dz * lane;
        q[0] -= dz * lane;
      }
    }
    const lengths = points
      .slice(1)
      .map(([x, z], i) => Math.hypot(x - points[i][0], z - points[i][1]));
    const length = lengths.reduce((sum, l) => sum + l, 0);
    return (f) => {
      let distance = f * length;
      for (let i = 0; i < lengths.length; i++) {
        const l = lengths[i];
        if (l > 0 && distance <= l) {
          const [x, z] = points[i],
            [m, n] = points[i + 1];
          const ratio = distance / l;
          return [
            x + (m - x) * ratio,
            z + (n - z) * ratio,
            Math.atan2(m - x, n - z),
            motor && i > 0 && i < lengths.length - 1,
          ];
        }
        distance -= l;
      }
      return [u, v, 0, false];
    };
  }
  const southBank = homes.filter(([, z]) => z > 14);
  const people = population.map(({ g, segments }, i) => {
    const nightShift =
      g === 0 &&
      segments.some(
        (s) => s.activity === "T" && (s.start < 320 || s.start >= 1360),
      );
    const dest = {
      H: entrance(pick(nightShift && i % 2 === 0 ? southBank : homes), "H"),
      S: entrance(pick(schools), "S"),
      W: entrance(pick(work), "W"),
      O: entrance(pick(other), "O"),
    };
    function station(s) {
      const [, x, z] = s;
      const road = zs.reduce((a, b) =>
        Math.abs(a - z) < Math.abs(b - z) ? a : b,
      );
      return {
        x: x + 1.53,
        z: road + 1.38,
        cross: Math.round(x / 12) * 12,
        road,
      };
    }
    const paths = segments.map((s) => {
      if (s.activity !== "T") return { ...s, loc: dest[s.activity].walk };
      const from = dest[s.from],
        to = dest[s.to],
        itinerary = metro.plan(s, from, to);
      if (itinerary)
        return {
          ...s,
          itinerary,
          access: route(from, station(itinerary.a), false),
          egress: route(station(itinerary.b), to, false),
        };
      const bus = s.mode === "school" || s.mode === "transit";
      return { ...s, bus, loc: route(from, to, bus || s.mode === "car") };
    });
    return { g, segments: paths, phase: rand() * Math.PI * 2 };
  });
  function fleet(type, n) {
    const mesh = new T.InstancedMesh(geo[type], new T.MeshBasicMaterial(), n);
    mesh.frustumCulled = false;
    world.add(mesh);
    return mesh;
  }
  const bodies = fleet(1, 240),
    heads = fleet(2, 240),
    cars = fleet(0, 480),
    headlamps = fleet(0, 960),
    legs = fleet(0, 480),
    rings = fleet(1, 240),
    trails = fleet(2, 960);
  const beams = new T.InstancedMesh(
    poolsMesh.geometry,
    poolsMesh.material.clone(),
    population.length,
  );
  beams.frustumCulled = false;
  world.add(beams);
  const movingParts = [
    bodies,
    heads,
    cars,
    headlamps,
    beams,
    legs,
    rings,
    trails,
  ];
  function put(mesh, x, y, z, w, h, d, angle, color) {
    temp.position.set(x, y, z);
    temp.rotation.set(0, angle, 0);
    temp.scale.set(w, h, d);
    temp.updateMatrix();
    mesh.setMatrixAt(mesh.count, temp.matrix);
    mesh.setColorAt(mesh.count++, col.set(color));
  }
  draw = () => {
    const minutes = t * 60 + 1e-8;
    const day = Math.max(
      0,
      Math.min(1, (Math.sin(((t - 6) * Math.PI) / 12) + 0.25) * 2.1),
    );
    illuminate(day);
    updateAttractions(t, day);
    beams.material.opacity = 0.68 * (1 - day);
    for (const m of movingParts) m.count = 0;
    const riders = [];
    people.forEach(({ g, segments, phase }, i) => {
      if (!active(g)) return;
      let {
        activity,
        start,
        duration,
        loc,
        bus,
        itinerary,
        access,
        egress,
        mode,
      } = atMinute(segments, minutes);
      let elapsed = (minutes - start + 1440) % 1440;
      if (itinerary) {
        if (elapsed < itinerary.entry) {
          loc = access;
          duration = itinerary.entry;
        } else if (elapsed >= itinerary.exit) {
          loc = egress;
          duration -= itinerary.exit;
          elapsed -= itinerary.exit;
        } else {
          riders.push({ itinerary, g, index: i });
          return;
        }
      }
      if (!loc) return;
      const f = elapsed / duration;
      const going = activity === "T",
        c = colors[g];
      const progress = f + 0.55 * Math.sin(phase) * f * (1 - f);
      const [x, z, angle, driving] = loc(progress);
      const step = Math.sin(f * (going ? 155 : 80) + phase) * 0.16;
      if (going) {
        for (let q = 1; q <= 4; q++) {
          const [a, b] = loc(Math.max(0, progress - q * 0.013));
          put(
            trails,
            a,
            0.22,
            b,
            0.46 - q * 0.065,
            0.19,
            0.46 - q * 0.065,
            0,
            c,
          );
        }
      }
      if (mode === "bike") {
        for (const end of [-1, 1]) {
          const a = x + Math.sin(angle) * end * 0.49,
            b = z + Math.cos(angle) * end * 0.49;
          put(cars, a, 0.36, b, 0.15, 0.55, 0.55, angle, 0x17243b);
        }
        put(bodies, x, 0.78, z, 0.29, 0.24, 1.3, angle, c);
        put(legs, x, 1.04, z, 0.45, 0.64, 0.42, angle, c);
        put(heads, x, 1.55, z, 0.48, 0.47, 0.48, angle, 0xffcf9f);
      } else if (driving) {
        const l = bus ? 2.65 : 1.45;
        put(cars, x, 0.45, z, 0.8, 0.63, l, angle, c);
        put(cars, x, 0.846, z, 0.72, 0.21, l * 0.66, angle, 0xffffff);
        if (day < 0.75) {
          const ahead = l / 2 + 1.2;
          temp.position.set(
            x + ahead * Math.sin(angle),
            0.065,
            z + ahead * Math.cos(angle),
          );
          temp.rotation.set(-Math.PI / 2, angle, 0, "YXZ");
          temp.scale.set(2.1, 3.8, 1);
          temp.updateMatrix();
          beams.setMatrixAt(beams.count++, temp.matrix);
          for (const side of [-1, 1])
            for (const end of [-1, 1]) {
              const offset = side * 0.245,
                long = end * l * 0.51;
              put(
                headlamps,
                x + offset * Math.cos(angle) + long * Math.sin(angle),
                0.58,
                z - offset * Math.sin(angle) + long * Math.cos(angle),
                0.205,
                0.19,
                0.105,
                angle,
                end === 1 ? 0xfff9d6 : 0xff3b26,
              );
            }
        }
      } else {
        for (const side of [-1, 1]) {
          put(
            legs,
            x + side * (Math.cos(angle) * 0.11 + step * Math.sin(angle)),
            0.41,
            z + side * (step * Math.cos(angle) - Math.sin(angle) * 0.11),
            0.15,
            0.41,
            0.16,
            angle,
            0x1b2e4a,
          );
        }
        put(bodies, x, 0.84, z, 0.52, 0.68, 0.49, angle, c);
        put(
          heads,
          x,
          1.37 + Math.abs(step) * 0.34,
          z,
          0.49,
          0.5,
          0.49,
          0,
          [0xffc09a, 0xffd4ae, 0xb67857][i % 3],
        );
        put(
          rings,
          x,
          0.19,
          z,
          going ? 1.02 : 0.66,
          0.065,
          going ? 1.02 : 0.66,
          0,
          c,
        );
      }
    });
    for (const m of movingParts) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    if (underground) metro.draw(minutes, riders);
    if (closeRail) {
      const hide = world.children.filter((o) => o !== metro.scene && o.visible);
      for (const m of hide) m.visible = false;
      renderer.render(world, cam);
      for (const m of hide) m.visible = true;
    } else renderer.render(world, cam);
  };
  function resize() {
    renderer.setSize(model.clientWidth, model.clientHeight, false);
    camera();
  }
  new ResizeObserver(resize).observe(model);
  resize();
  let pointer = null;
  view.onpointerdown = (e) => {
    cancelAnimationFrame(anim);
    view.setPointerCapture(e.pointerId);
    pointer = [e.clientX, e.clientY, yaw, tilt];
  };
  view.onlostpointercapture = () => (pointer = null);
  view.onpointermove = (e) => {
    if (!pointer) return;
    yaw = pointer[2] - (e.clientX - pointer[0]) * 0.009;
    tilt = Math.min(
      underground && !closeRail ? 0.44 : 1.4,
      Math.max(0.35, pointer[3] + (e.clientY - pointer[1]) * 0.006),
    );
    camera();
  };
  view.onkeydown = (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      yaw += e.key === "ArrowLeft" ? -0.16 : 0.16;
      camera();
      e.preventDefault();
    }
  };
  get("in").onclick = () => {
    zoom = Math.min(underground && !closeRail ? 1.34 : 7, zoom * 1.22);
    camera();
  };
  get("out").onclick = () => {
    zoom = Math.max(0.8, zoom / 1.22);
    camera();
  };
  get("reset").onclick = () => {
    if (underground) {
      setTracks(false);
    } else {
      explore.value = "0";
      focusPlace();
    }
  };
  const place = new URLSearchParams(location.search).get("place");
  if (new URLSearchParams(location.search).get("view") === "metro")
    setLayer(true);
  else if (place) {
    const id = places.findIndex(
      (p) => p[0].toLowerCase() === place.toLowerCase(),
    );
    if (id >= 0) {
      explore.value = id + 1;
      focusPlace();
    }
  }
})();
