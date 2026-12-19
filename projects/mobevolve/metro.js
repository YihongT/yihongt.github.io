function montrealMetro(T, model, put, colors) {
  const hub = ["Berri-UQAM", 18, -7],
    west = ["Lionel-Groulx", -43, 2];
  const lines = [
    {
      color: 0x21ce89,
      interval: 8,
      step: 2,
      stations: [
        west,
        ["Atwater", -40, -7],
        ["Guy-Concordia", -35, -12],
        ["Peel", -27, -14],
        ["McGill", -18, -14],
        ["Place-des-Arts", -4, -14],
        ["Saint-Laurent", 6, -14],
        hub,
        ["Beaudry", 25, -7],
        ["Papineau", 32, -7],
        ["Frontenac", 38, -10],
        ["Préfontaine", 41, -15],
        ["Joliette", 43, -20],
        ["Pie-IX", 45, -25],
      ],
    },
    {
      color: 0xff8b34,
      interval: 8,
      step: 2,
      stations: [
        west,
        ["Georges-Vanier", -34, 2],
        ["Lucien-L’Allier", -26, 2],
        ["Bonaventure", -19, 2],
        ["Square-Victoria–OACI", -10, 2],
        ["Place-d’Armes", -1, 2],
        ["Champ-de-Mars", 9, 2],
        hub,
        ["Sherbrooke", 18, -16],
        ["Mont-Royal", 18, -25],
      ],
    },
    {
      color: 0xffd442,
      interval: 10,
      step: 5,
      stations: [
        hub,
        ["Jean-Drapeau", 10, 22],
        ["Longueuil–Université-de-Sherbrooke", 31, 29],
      ],
    },
  ];
  const depth = 32;
  const scene = new T.Group();
  scene.position.y = -depth;
  scene.visible = false;
  function batch(geometry, n) {
    const mesh = new T.InstancedMesh(geometry, new T.MeshBasicMaterial(), n);
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
    return mesh;
  }
  const track = batch(new T.BoxGeometry(), 640),
    stops = batch(new T.CylinderGeometry(0.5, 0.5, 1, 24), 90);
  const fleet = batch(new T.BoxGeometry(), 460),
    dots = batch(new T.SphereGeometry(0.5, 10, 8), 480);
  const stations = [...new Set(lines.flatMap((l) => l.stations))];
  const stems = batch(new T.BoxGeometry(), 120);
  stems.material.transparent = true;
  stems.material.opacity = 0.36;
  stems.material.depthWrite = false;
  put(track, 0, -1.05, 1, 102, 1.85, 70, 0, 0x0c203d);
  put(track, 0, -0.14, 1, 101.9, 0.25, 69.9, 0, 0x15304d);
  put(track, 0, 0.01, 14, 101.8, 0.05, 11.3, 0, 0x20486a);
  for (let x = -48; x <= 48; x += 12)
    put(track, x, 0.05, 1, 0.11, 0.06, 69, 0, 0x2a4962);
  for (const z of [-29, -17, -5, 7, 21, 33])
    put(track, 0, 0.05, z, 101, 0.06, 0.13, 0, 0x35536c);
  for (const s of stations) {
    const [, x, z] = s;
    const prominent =
      s === hub || s === west || s[0] === "Jean-Drapeau" || s[0] === "McGill";
    put(
      stems,
      x,
      depth / 2,
      z,
      prominent ? 0.49 : 0.12,
      depth - 2,
      prominent ? 0.49 : 0.12,
      0,
      prominent ? 0x24a3de : 0x3c6893,
    );
  }
  for (const line of lines) {
    line.stations.slice(1).forEach(([, u, v], i) => {
      const [, x, z] = line.stations[i],
        length = Math.hypot(u - x, v - z),
        angle = Math.atan2(u - x, v - z);
      put(
        track,
        (u + x) / 2,
        0.3,
        (v + z) / 2,
        2.28,
        0.36,
        length + 1,
        angle,
        0x102749,
      );
      put(
        track,
        (u + x) / 2,
        0.54,
        (v + z) / 2,
        1.6,
        0.14,
        length + 0.54,
        angle,
        line.color,
      );
      for (const s of [-1, 1])
        put(
          track,
          (u + x) / 2 + s * 0.47 * Math.cos(angle),
          0.64,
          (v + z) / 2 - s * 0.47 * Math.sin(angle),
          0.27,
          0.075,
          length,
          angle,
          0x14284a,
        );
    });
  }
  const labels = [];
  const shown = new Set([
    "Lionel-Groulx",
    "Guy-Concordia",
    "McGill",
    "Place-des-Arts",
    "Berri-UQAM",
    "Pie-IX",
    "Place-d’Armes",
    "Jean-Drapeau",
    "Mont-Royal",
    "Longueuil–Université-de-Sherbrooke",
    "Bonaventure",
    "Papineau",
  ]);
  for (const s of stations) {
    const [name, x, z] = s,
      d = s === hub || s === west ? 3.55 : 1.92;
    put(stops, x, 0.77, z, d, 0.28, d, 0, 0xffffff);
    put(stops, x, 0.94, z, d * 0.63, 0.15, d * 0.63, 0, 0x142444);
    if (!shown.has(name)) continue;
    const label = document.createElement("span");
    label.textContent = name.startsWith("Longueuil") ? "Longueuil" : name;
    document.getElementById("stations").append(label);
    labels.push({ label, s });
  }
  function project(cam, close) {
    stems.visible = !close;
    const used = [];
    for (const { label, s } of labels
      .slice()
      .sort((a, b) => Number(b.s === hub) - Number(a.s === hub))) {
      const [name, x, z] = s,
        p = new T.Vector3(x, 1.5 - depth, z).project(cam);
      const left = ((1 + p.x) * model.clientWidth) / 2,
        top = ((1 - p.y) * model.clientHeight) / 2;
      const w = label.offsetWidth / 2;
      const dx = Math.min(model.clientWidth - w - 5, Math.max(w + 5, left));
      const y = top + (z >= 0 || name === "Papineau" || s === hub ? 19 : -19);
      const hide =
        (!close &&
          ![
            "Berri-UQAM",
            "Lionel-Groulx",
            "McGill",
            "Jean-Drapeau",
            "Pie-IX",
            "Place-d’Armes",
          ].includes(name)) ||
        y < 59 ||
        y > model.clientHeight - 52 ||
        Math.abs(p.x) > 1 ||
        used.some(
          ([a, b, c]) => Math.abs(a - dx) < w + c + 5 && Math.abs(y - b) < 22,
        );
      label.style.visibility = hide ? "hidden" : "visible";
      label.style.left = dx + "px";
      label.style.top = y + "px";
      if (!hide) used.push([dx, y, w]);
    }
  }
  function service(line, dir) {
    const stops = dir === 1 ? line.stations : line.stations.slice().reverse();
    return { ...line, stops, dir, first: 330 + (dir === 1 ? 0 : 3) };
  }
  const paths = lines.flatMap((l) => [service(l, 1), service(l, -1)]);
  function position(path, age) {
    const { step, stops } = path;
    const i = Math.max(0, Math.min(stops.length - 2, Math.floor(age / step)));
    const [, a, b] = stops[i],
      [, c, d] = stops[i + 1];
    const f = T.MathUtils.smoothstep(age - i * step, 0.43, step);
    const angle = Math.atan2(c - a, d - b);
    return [
      a + (c - a) * f + Math.cos(angle) * 0.48,
      b + (d - b) * f - Math.sin(angle) * 0.48,
      angle,
    ];
  }
  function leg(src, dst, time) {
    const p = paths.find(
      (p) =>
        p.stops.includes(src) && p.stops.indexOf(dst) > p.stops.indexOf(src),
    );
    if (!p) return null;
    const offset = p.stops.indexOf(src) * p.step;
    const start =
      p.first +
      Math.max(0, Math.ceil((time - p.first - offset) / p.interval)) *
        p.interval;
    return {
      p,
      start,
      enter: start + offset,
      exit: start + p.stops.indexOf(dst) * p.step,
      src,
      dst,
    };
  }
  const nearest = (point) =>
    stations.reduce((a, b) =>
      distance(point, a) < distance(point, b) ? a : b,
    );
  const distance = (point, s) => Math.hypot(point.x - s[1], point.z - s[2]);
  function plan(s, from, to) {
    if (s.mode !== "transit" || s.start < 330 || s.start + s.duration >= 1440)
      return null;
    const a = nearest(from),
      b = nearest(to);
    if (a === b || distance(from, a) + distance(to, b) > 34) return null;
    const ready =
      s.start + Math.min(s.duration * 0.28, 3 + distance(from, a) * 0.57);
    const direct = leg(a, b, ready);
    const routes = direct ? [[direct]] : [];
    for (const via of [west, hub]) {
      const first = leg(a, via, ready);
      if (first) {
        const second = leg(via, b, first.exit + 1.7);
        if (second) routes.push([first, second]);
      }
    }
    const legs = routes.sort((a, b) => a.at(-1).exit - b.at(-1).exit)[0];
    if (!legs || legs.at(-1).exit > s.start + s.duration - 3) return null;
    const entry = ready - s.start,
      exit = legs.at(-1).exit - s.start;
    return { a, b, legs, entry, exit };
  }
  function draw(time, riders) {
    fleet.count = dots.count = 0;
    const open = time >= 330;
    if (open)
      for (const path of paths) {
        const age = time - path.first,
          span = path.step * (path.stops.length - 1);
        for (
          let n = Math.floor(age / path.interval);
          n >= 0 && age - n * path.interval <= span + 0.5;
          n--
        ) {
          const elapsed = age - n * path.interval;
          const [x, z, a] = position(path, elapsed);
          for (let i = -1; i <= 1; i++) {
            const u = x + Math.sin(a) * i * 1.55,
              v = z + Math.cos(a) * i * 1.55;
            put(fleet, u, 1.34, v, 0.83, 0.72, 1.42, a, 0x2288d3);
            put(fleet, u, 1.59, v, 0.88, 0.29, 1.26, a, 0x092343);
            put(fleet, u, 1.81, v, 0.88, 0.16, 1.4, a, 0xe0f4ff);
            put(fleet, u, 1.93, v, 0.49, 0.09, 1.03, a, 0x60bbfa);
          }
          put(
            fleet,
            x + 2.29 * Math.sin(a),
            1.41,
            z + 2.29 * Math.cos(a),
            0.73,
            0.33,
            0.12,
            a,
            0xffea9e,
          );
        }
      }
    for (const { itinerary, g, index } of riders) {
      const { legs } = itinerary;
      const ride = legs.find((l) => time >= l.enter && time < l.exit);
      let x, z;
      if (ride) {
        const [u, v, a] = position(ride.p, time - ride.start);
        const shift = ((index % 3) - 1) * 1.55;
        x = u + Math.sin(a) * shift;
        z = v + Math.cos(a) * shift;
      } else {
        const next = legs.find((l) => time < l.enter);
        if (!next) continue;
        const angle = index + Math.min(1, (next.enter - time) / 2) * Math.PI;
        x = next.src[1] + 1.36 * Math.cos(angle);
        z = next.src[2] + 1.36 * Math.sin(angle);
      }
      put(dots, x, 2.41, z, 1.35, 1.35, 1.35, 0, 0xffffff);
      put(dots, x, 2.79, z, 1.04, 1.04, 1.04, 0, colors[g]);
    }
    for (const m of [fleet, dots]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    const status = document.getElementById("rail-status");
    const message = open
      ? riders.length + (riders.length === 1 ? " metro rider" : " metro riders")
      : "Métro closed";
    if (status.textContent !== message) status.textContent = message;
  }
  return { project, plan, draw, stations, scene, depth };
}
