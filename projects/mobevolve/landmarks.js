function buildMontreal({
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
}) {
  const slate = 0x42546b,
    stone = 0xe0d2bd,
    trim = 0xfff6df,
    metal = 0x245358,
    glass = 0x224763,
    green = 0x479c8d;
  const cyl = (x, y, z, w, h, c) => part(1, x, y, z, w, h, w, c);
  const orb = (x, y, z, w, h, d, c) => part(2, x, y, z, w, h, d, c);
  function cap(x, y, z, w, h, d, c) {
    temp.matrix.makeRotationY(Math.PI / 4);
    const e = temp.matrix.elements;
    for (let i = 0; i < 12; i += 4) {
      e[i] *= w;
      e[i + 1] *= h;
      e[i + 2] *= d;
    }
    temp.matrix.setPosition(x, y, z);
    batches[3].push([temp.matrix.clone(), c]);
  }
  const glow = (...args) => part(5, ...args);
  function beam(a, b, w, c, lit = false) {
    const v = new T.Vector3(...a),
      u = new T.Vector3(...b);
    temp.position.lerpVectors(v, u, 0.5);
    temp.scale.set(w, v.distanceTo(u), w);
    temp.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      u.sub(v).normalize(),
    );
    temp.updateMatrix();
    batches[lit ? 5 : 0].push([temp.matrix.clone(), c]);
  }
  function cross(x, y, z, h, lit = false) {
    const mat = lit ? glow : box;
    mat(x, y, z, h * 0.088, h, h * 0.1, trim);
    mat(x, y + h * 0.13, z, h * 0.63, h * 0.087, h * 0.1, trim);
  }
  function columns(x, y, z, n, span, h) {
    for (let i = 0; i < n; i++) {
      const a = x + span * (i / (n - 1) - 0.5);
      cyl(a, y + h / 2, z, 0.29, h, trim);
      box(a, y + 0.12, z, 0.44, 0.24, 0.44, stone);
      box(a, y + h, z, 0.43, 0.2, 0.43, trim);
    }
  }
  function stairs(x, z, w, h, d, n) {
    for (let i = 1; i <= n; i++)
      box(
        x,
        (i * h) / (2 * n),
        z - ((i - 0.5) * d) / n,
        w,
        (i * h) / n,
        d / n + 0.02,
        i % 2 ? stone : trim,
      );
  }
  function sign(x, y, z, w, h, label, bg, fg) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 192);
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 152px Arial";
    if (bg === "transparent") {
      ctx.shadowColor = "#ff1b16";
      ctx.shadowBlur = 12;
      ctx.lineWidth = 10;
      ctx.strokeStyle = "#981522";
      ctx.strokeText(label, 256, 103, 474);
    }
    ctx.fillText(label, 256, 103, 474);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: bg === "transparent" }),
    );
    mesh.position.set(x, y, z);
    world.add(mesh);
  }
  function hill() {
    for (const [x, z, w, h, d] of [
      [-27, -23, 25, 15, 16],
      [-19, -25, 16, 11, 14],
      [-34, -24, 15, 10, 15],
    ]) {
      orb(x, -0.2, z, w, h, d, 0x559465);
      for (let j = 0; j < 128; j++) {
        const a = rand() * Math.PI * 2,
          r = Math.sqrt(rand()) * 0.96,
          b = 1 + rand();
        orb(
          x + w * 0.5 * r * Math.cos(a),
          h * 0.49 * Math.sqrt(1 - r * r),
          z + d * 0.5 * r * Math.sin(a),
          b,
          b * 1.4,
          b,
          pick([0x20755b, 0x417946, 0x70a758, 0x90b664, 0x277457]),
        );
      }
    }
    cross(-26, 10.15, -23, 5.5, true);
    for (const s of [-1, 1])
      beam([-26 + s * 0.74, 7.1, -23], [-26, 12.8, -23], 0.12, trim);
    box(-25, 5.2, -17.9, 5, 0.42, 2.5, stone);
  }
  function oratory(x, z) {
    orb(x, -0.3, z, 14, 5.8, 14, 0x658858);
    box(x, 1.47, z, 8.6, 3, 7.5, 0x98948b);
    box(x, 4.72, z - 1, 7.5, 4.9, 6, stone);
    box(x, 5.12, z + 0.4, 9.35, 4.35, 2.75, 0xc4b69f);
    box(x, 5.2, z + 2.4, 5.1, 4.2, 2.25, stone);
    box(x, 5.17, z + 3.56, 4.21, 3.15, 0.12, slate);
    columns(x, 3.12, z + 3.8, 6, 4.55, 3.78);
    box(x, 7.1, z + 3.35, 5.62, 0.5, 1.64, trim);
    cap(x, 7.74, z + 3, 5.75, 1.08, 2.65, stone);
    stairs(x, z + 6.9, 4, 3.16, 3.6, 14);
    for (const s of [-1, 1]) {
      box(x + s * 3, 2.7, z + 4, 1.6, 0.45, 1.7, stone);
      for (let j = 0; j < 5; j++)
        tree(x + s * (3.38 + rand()), z + 3.9 - j * 1.75, 0.94);
    }
    cyl(x, 7.9, z - 0.75, 6.5, 1.75, stone);
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI) / 10;
      cyl(
        x + 3.13 * Math.cos(a),
        8.04,
        z - 0.75 + 3.13 * Math.sin(a),
        0.32,
        1.44,
        trim,
      );
    }
    for (let k = 0; k < 20; k++) {
      const a = (k * Math.PI) / 10;
      glow(
        x + 3.23 * Math.cos(a),
        8.04,
        z - 0.75 + 3.23 * Math.sin(a),
        0.15,
        1.04,
        0.14,
        0xffcf8c,
      );
    }
    cyl(x, 8.8, z - 0.75, 6.92, 0.32, green);
    orb(x, 8.75, z - 0.75, 6.42, 7, 6.42, green);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const p = (b) => [
        x + 3.24 * Math.cos(a) * Math.cos(b),
        8.75 + 3.53 * Math.sin(b),
        z - 0.75 + 3.24 * Math.sin(a) * Math.cos(b),
      ];
      for (let j = 0; j < 6; j++)
        beam(p(j * 0.26), p((j + 1) * 0.26), 0.065, 0x7fc0a9);
    }
    cyl(x, 12.48, z - 0.75, 1.14, 1.18, stone);
    orb(x, 13.1, z - 0.75, 1.38, 1.25, 1.38, green);
    cross(x, 14.1, z - 0.75, 1.4, true);
  }
  function notreDame(x, z) {
    const limestone = 0xb7afa2;
    box(x, 3.2, z - 1, 7.9, 6, 7, limestone);
    cap(x, 6.92, z - 1, 8, 2, 7.3, slate);
    box(x, 3.75, z + 2.45, 6.8, 7, 1.4, stone);
    for (let k = -1; k <= 1; k++) {
      const a = x + k * 1.69;
      for (const y of [1.95, 5.22]) {
        box(a, y, z + 3.2, 1.11, 2.02, 0.16, glass);
        box(a, y, z + 3.31, 0.08, 2.08, 0.09, stone);
        for (const side of [-1, 1])
          beam(
            [a + side * 0.59, y + 0.96, z + 3.27],
            [a, y + 1.72, z + 3.27],
            0.145,
            trim,
          );
      }
    }
    for (const s of [-1, 1]) {
      const a = x + s * 3.63;
      box(a, 5.48, z + 2.4, 2.23, 10.65, 2.45, limestone);
      for (const y of [3.64, 7.17, 10.6])
        box(a, y, z + 2.4, 2.59, 0.26, 2.82, trim);
      for (const t of [-1, 1]) {
        for (const y of [2.15, 5.55, 8.98]) {
          box(a + t * 0.39, y, z + 3.65, 0.5, 2.1, 0.08, glass);
          box(a + s * 1.13, y, z + 2.4 + t * 0.49, 0.08, 2.1, 0.54, glass);
          for (const side of [-1, 1])
            beam(
              [a + t * 0.39 + side * 0.26, y + 1, z + 3.75],
              [a + t * 0.39, y + 1.43, z + 3.75],
              0.09,
              trim,
            );
        }
        for (const f of [-1, 1]) {
          const b = a + t * 1.08,
            c = z + 2.4 + f * 1.2;
          box(b, 5.95, c, 0.31, 11.5, 0.31, stone);
          cap(b, 12.1, c, 0.51, 1.25, 0.51, slate);
        }
        for (let j = 0; j < 5; j++) {
          box(x + s * 3.98, 3.13, z - 4.4 + j * 1.28, 0.46, 5.74, 0.27, stone);
          box(x + s * 4.035, 3.18, z - 3.77 + j * 1.28, 0.12, 3, 0.62, glass);
        }
      }
      box(a, 10.91, z + 2.4, 1.94, 0.22, 2.04, slate);
    }
    box(x, 7.32, z + 2.85, 5.55, 0.29, 1.2, trim);
    cross(x, 8.32, z + 2.9, 1.72, true);
    stairs(x, z + 4.67, 5, 0.6, 1.37, 6);
  }
  function campus(x, z) {
    box(x, 0.28, z, 9.3, 0.16, 9.2, 0x7faf70);
    box(x, 0.4, z + 1, 1.65, 0.08, 6.8, trim);
    for (const s of [-1, 1]) {
      tower(x + s * 3.42, z - 1.46, 2.5, 3.67, 3.64, 0xb8ada1, false, "school");
      cap(x + s * 3.42, 4.39, z - 1.46, 2.78, 1.06, 3.9, slate);
      for (const a of [1.42, 2.8])
        box(x + s * a, 1.33, z + 4.38, 0.45, 2, 0.49, stone);
      box(x + s * 2.1, 2.41, z + 4.38, 2, 0.31, 0.72, trim);
      tree(x + s * 3.55, z + 2.27);
    }
    tower(x, z - 2.26, 4.52, 4.8, 3.96, stone, false, "school");
    columns(x, 0.7, z + 0.39, 6, 3.93, 3.9);
    box(x, 4.71, z + 0.13, 4.57, 0.41, 1.35, trim);
    cap(x, 5.37, z + 0.09, 4.71, 1.08, 1.87, stone);
    stairs(x, z + 1.46, 4.75, 0.72, 0.94, 5);
    cyl(x, 5.86, z - 1.76, 1.81, 1.72, trim);
    orb(x, 6.87, z - 1.76, 2.24, 1.97, 2.24, green);
    cyl(x, 8.6, z - 1.76, 0.074, 2.17, slate);
    box(x + 0.59, 9.32, z - 1.76, 1.22, 0.72, 0.06, 0xce173e);
    sign(x, 1.74, z - 0.21, 1.74, 0.62, "McGill", "#b92638", "#fff");
  }
  function mila(x, z) {
    tower(x, z - 1.1, 8.85, 5.14, 5.9, 0xa6523e, false, "office");
    for (const side of [-1, 1])
      for (let k = 0; k <= 7; k++)
        box(
          x - 4.3 + k * 1.17,
          2.95,
          z - 1.1 + side * 2.99,
          0.18,
          5.38,
          0.2,
          0xc57155,
        );
    for (let j = 0; j < 4; j++)
      box(x, 1.65 + j * 1.28, z + 1.95, 8.82, 0.17, 0.13, 0x75362b);
    tower(x + 1.14, z + 0.41, 5.1, 7.08, 4.33, 0x343b4d, true, "office");
    for (let i = 0; i < 5; i++)
      box(x - 0.91 + i, 3.86, z + 2.66, 0.095, 7.15, 0.12, slate);
    box(x + 1.1, 1.55, z + 3.08, 5.78, 0.19, 1.19, slate);
    sign(x + 1.07, 5.38, z + 2.76, 4.58, 1.87, "Mila", "#1c143c", "#ffffff");
    for (let k = 0; k < 4; k++) tree(x - 3.9 + k * 2.61, z + 4.05, 0.55);
  }
  function triplex(x, z) {
    for (const b of [-1, 1])
      for (const k of [-1, 0, 1]) {
        const a = x + k * 2.88,
          f = z + b * 1.95,
          h = 4.42 + rand() * 0.65;
        const c = pick([
          0x994939, 0xd18261, 0xc6b2a3, 0xd9bc9f, 0x964d43, 0xb85a43,
        ]);
        tower(a, f, 2.84, h, 3.55, c, false);
        box(a, h + 0.41, f, 2.88, 0.2, 3.68, slate);
        box(a, h + 0.65, f + b * 1.69, 2.85, 0.28, 0.25, stone);
        for (const y of [1.76, 3.05]) {
          box(a, y, f + b * 1.99, 2.43, 0.13, 0.65, trim);
          box(a, y + 0.38, f + b * 2.26, 2.42, 0.071, 0.08, slate);
          for (let i = -2; i <= 2; i++)
            box(
              a + i * 0.56,
              y + 0.22,
              f + b * 2.26,
              0.068,
              0.42,
              0.067,
              slate,
            );
        }
        for (let n = 0; n < 8; n++)
          box(
            a - 1 + n * 0.23,
            0.37 + n * 0.18,
            f + b * 2.41,
            0.29,
            0.16,
            0.53,
            0x34434a,
          );
        beam(
          [a - 1, 0.88, f + b * 2.67],
          [a + 0.72, 2.23, f + b * 2.67],
          0.09,
          slate,
        );
      }
  }
  function downtown(x, z, i) {
    if (i === 2) {
      tower(x, z, 3, 17, 8, stone, true, "office");
      tower(x, z, 8, 17, 3, stone, true, "office");
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          box(x + a * 1.4, 8.95, z + b * 4.06, 0.25, 17.2, 0.25, trim);
          box(x + a * 4.06, 8.95, z + b * 1.4, 0.25, 17.2, 0.25, trim);
        }
      cyl(x, 18.8, z, 0.2, 3.7, slate);
      glow(x, 20.6, z, 0.31, 0.3, 0.31, 0xff4834);
    } else if (i === 3) {
      tower(x, z, 6.4, 19.2, 6.4, 0xc99c83, true, "office");
      for (const s of [-1, 1])
        for (const a of [-1, 1]) {
          box(x + s * 2.95, 10, z + a * 3.23, 0.51, 19, 0.4, 0xd7a48b);
          box(x + s * 3.23, 10, z + a * 2.95, 0.4, 19, 0.51, 0xd7a48b);
        }
      cap(x, 21.95, z, 6.77, 4.88, 6.77, 0x497e83);
      for (const s of [-1, 1])
        for (const a of [-1, 1])
          beam([x + s * 3.26, 19.62, z + a * 3.26], [x, 24.46, z], 0.122, trim);
    } else {
      tower(x - 1, z - 1, 5.13, 13.4, 5.2, 0x87a8b3, true, "office");
      tower(x + 2.2, z + 1, 3.33, 9.5, 4.35, 0x9db6d3, true, "office");
      tower(x - 1.8, z + 2.86, 4.88, 3.8, 1.95, stone, false, "office");
    }
  }
  function oldPort(x, z, market) {
    for (const s of [-1, 1]) {
      tower(
        x,
        z + s * 2.08,
        8.68,
        3.73,
        3.4,
        market ? stone : pick([0xb68b73, stone, 0xc6b49b]),
        false,
        "market",
      );
      cap(x, 4.74, z + s * 2.08, 9.02, 1.52, 3.83, slate);
      for (let i = -3; i <= 3; i += 2)
        box(x + i, 4.4, z + s * 3.2, 0.64, 0.64, 0.66, trim);
    }
    if (market) {
      cyl(x, 5.66, z, 3, 3, stone);
      orb(x, 7.26, z, 3.72, 3.55, 3.72, 0xadbec9);
      cyl(x, 9.21, z, 0.63, 1.9, slate);
      cross(x, 10.38, z, 0.9);
      columns(x, 0.46, z + 4.07, 6, 5, 3.42);
    }
  }
  function habitat(x, z) {
    for (let k = 0; k < 5; k++)
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 2; j++) {
          if (k > 1 + ((i * 5 + j * 3) % 4)) continue;
          const a = x + (i - 1.5) * 2.2 + (k % 2) * 0.62,
            b = z + (j - 0.5) * 3.63 + Math.sin(i + k) * 0.78,
            y = 1.18 + k * 1.76;
          box(a, y, b, 2.14, 1.72, 3.58, 0xddcdb5);
          box(a, y, b + 1.8, 1.64, 0.89, 0.08, glass);
          box(a + 1.1, y, b, 0.11, 0.91, 1.8, glass);
          box(a, y + 0.9, b, 2.15, 0.1, 3.61, trim);
          if (k >= 2) orb(a + 0.6, y + 1.15, b + 0.94, 0.62, 0.69, 0.66, green);
        }
  }
  function dome(x, z) {
    const r = 5.99,
      cy = 4.98;
    x -= 1;
    box(x, 0.26, z, 11.47, 0.4, 9.76, 0x79ae65);
    box(x, 1.47, z, 5.1, 2.48, 4.08, 0x58869d);
    box(x, 3.32, z, 3.01, 1.31, 2.9, 0xe4ad61);
    const shape = new T.IcosahedronGeometry(r, 4);
    const edges = new T.EdgesGeometry(shape, 1);
    const positions = edges.attributes.position;
    for (let i = 0; i < positions.count; i += 2) {
      const point = (n) => [
        x + positions.getX(n),
        cy + positions.getY(n),
        z + positions.getZ(n),
      ];
      const a = point(i),
        b = point(i + 1);
      if (Math.min(a[1], b[1]) > -0.25) beam(a, b, 0.091, 0xa5c7df, true);
    }
    for (let k = 0; k < 9; k++)
      tree(x + rand() * 10 - 5, z + rand() * 3 - 4, 0.7);
    shape.dispose();
    edges.dispose();
  }
  function stadium(x, z) {
    orb(x, 1.38, z, 11, 4.44, 8.4, trim);
    orb(x, 3, z, 7.85, 1.68, 5.9, 0x819cad);
    const top = [x + 1, 15.7, z - 1.88];
    beam([x + 4.55, 0.32, z - 3.97], top, 2.3, trim);
    beam([x + 3.57, 0.32, z - 3.97], top, 1.4, stone);
    box(x + 1, 15.78, z - 1.88, 2.41, 1.02, 1.92, slate);
    for (let i = 0; i < 26; i++) {
      const a = (i * Math.PI) / 13;
      const b = [x + 4 * Math.cos(a), 3.19, z + 3.06 * Math.sin(a)];
      beam(
        [x + 5.49 * Math.cos(a), 0.39, z + 4.5 * Math.sin(a)],
        b,
        0.27,
        stone,
      );
      if (i % 2 === 0) beam(top, b, 0.06, trim);
    }
  }
  function bridge(x) {
    for (const side of [-1, 1]) {
      const a = x + side * 1.66;
      const p = (i) => [
        a,
        0.69 + [0, 1, 2, 4, 6.8, 4, 3.14, 2.83, 3.14, 4, 6.8, 4, 2, 1, 0][i],
        3.5 + 1.5 * i,
      ];
      for (let i = 0; i <= 14; i++) {
        const v = p(i),
          base = [a, 0.12, v[2]];
        beam(base, v, 0.18, metal);
        if (i > 0) {
          beam(p(i - 1), v, 0.32, 0x237e70);
          beam(
            i % 2 ? base : v,
            i % 2 ? p(i - 1) : [a, 0.12, v[2] - 1.5],
            0.15,
            green,
          );
          beam(
            p(i - 1),
            v.map((q, k) => (k === 1 ? q + 0.15 : q)),
            0.058,
            0x59d7ac,
            true,
          );
        }
        if (i === 4 || i === 10) {
          box(a, 0.16, v[2], 0.75, 3.2, 0.84, 0xb9bcad);
          beam([a - 1.66 * side, v[1], v[2]], v, 0.3, metal);
          cap(a, v[1] + 0.64, v[2], 0.55, 1.15, 0.55, metal);
        }
      }
    }
  }
  function wheel(x, z) {
    const y = 7.9,
      r = 6.24;
    for (const side of [-1, 1])
      for (const t of [-1, 1])
        beam(
          [x + side * 2.9, 0.31, z + t * 1.22],
          [x, y, z + t * 0.56],
          0.28,
          trim,
        );
    box(x, 0.72, z, 6.7, 1.2, 3, stone);
    const frame = new T.Group();
    frame.position.set(x, y, z);
    world.add(frame);
    const cabins = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshBasicMaterial(),
      28,
    );
    const ring = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshBasicMaterial({ color: 0xe8f8ff }),
      168,
    );
    frame.add(cabins, ring);
    const pt = (i, b) =>
      new T.Vector3(
        r * Math.cos((i * Math.PI) / 14),
        r * Math.sin((i * Math.PI) / 14),
        b,
      );
    let n = 0;
    function link(a, b, w) {
      temp.position.lerpVectors(a, b, 0.5);
      temp.scale.set(w, a.distanceTo(b), w);
      temp.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        b.sub(a).normalize(),
      );
      temp.updateMatrix();
      ring.setMatrixAt(n++, temp.matrix);
    }
    for (let i = 0; i < 28; i++) {
      for (const b of [-0.38, 0.38]) {
        link(pt(i, b), pt(i + 1, b), 0.15);
        link(pt(i, b), new T.Vector3(0, 0, b), 0.055);
        link(pt(i, b), pt(i + 1, -b), 0.09);
      }
      cabins.setColorAt(i, new T.Color(i % 4 === 0 ? 0xe74241 : 0x244873));
    }
    cabins.frustumCulled = false;
    cyl(x, y, z, 0.88, 0.78, trim);
    orb(x, y, z, 1, 1, 1.68, 0xf25a46);
    return (t, day) => {
      frame.rotation.z = (t * Math.PI) / 2;
      for (let i = 0; i < 28; i++) {
        temp.position.copy(pt(i, 0));
        temp.position.multiplyScalar(1.06);
        temp.scale.set(0.66, 0.78, 1.02);
        temp.rotation.set(0, 0, -frame.rotation.z);
        temp.updateMatrix();
        cabins.setMatrixAt(i, temp.matrix);
      }
      cabins.instanceMatrix.needsUpdate = true;
      ring.material.color.setRGB(0.36 + 0.64 * day, 0.79 + 0.2 * day, 1);
    };
  }
  function waterfront() {
    for (const x of [-17, -7, 7, 20]) {
      box(x, -0.31, 10.3, 5.1, 0.9, 4.72, 0xb39077);
      box(x, 0.21, 10.3, 4.86, 0.2, 4.62, stone);
      if (x < 0) box(x, 0.39, 10.3, 3.98, 0.2, 3.9, 0x7aad6a);
    }
    const x = 20,
      z = 10.8;
    box(x, 3.6, z, 1.85, 7.55, 1.85, trim);
    box(x, 7.32, z, 2.27, 0.35, 2.27, trim);
    cap(x, 8.18, z, 2.16, 1.48, 2.16, green);
    for (let j = 0; j < 16; j++)
      orb(
        x + 0.56 * Math.cos((j * Math.PI) / 8),
        6.24 + 0.56 * Math.sin((j * Math.PI) / 8),
        z + 0.95,
        0.15,
        0.15,
        0.095,
        slate,
      );
    beam([x, 6.23, z + 0.96], [x - 0.23, 6.6, z + 0.96], 0.105, slate);
    beam([x, 6.23, z + 0.96], [x + 0.44, 6.23, z + 0.96], 0.11, slate);
    for (const [a, b] of [
      [-12, 11],
      [-2, 10],
      [15, 10],
      [-36, 16],
      [28, 17],
    ]) {
      box(a, -0.38, b, 3.71, 0.62, 1.21, trim);
      box(a, 0.16, b, 2.06, 0.58, 1.03, 0x587e94);
      box(a, 0.53, b, 2.18, 0.18, 1.17, trim);
      cyl(a, 0.97, b, 0.1, 0.94, slate);
    }
    bridge(36);
    attractions.push(wheel(8.1, 10.7));
    return (t, day) => attractions.forEach((update) => update(t, day));
  }
  const attractions = [];
  function germain(x, z) {
    const ink = 0x213248,
      aqua = 0x00a5bb,
      gold = 0xffc413,
      rose = 0xf72771,
      leaf = 0x00b66c,
      violet = 0x9148c0;
    const bands = [
      [aqua, leaf, gold, rose, violet, aqua, leaf, gold],
      [gold, leaf, aqua, leaf, rose, gold, violet, rose],
      [rose, aqua, leaf, gold, leaf, aqua, gold, rose],
      [aqua, violet, rose, gold, leaf, gold, rose, aqua],
      [leaf, aqua, violet, rose, gold, rose, aqua, leaf],
      [violet, rose, gold, leaf, aqua, violet, rose, aqua],
      [rose, gold, rose, aqua, violet, rose, gold, leaf],
    ];
    box(x, 7, z, 6.4, 13.6, 5.2, ink);
    for (let i = -3; i <= 3; i++) {
      box(x + i * 0.85, 7, z - 2.63, 0.78, 12.68, 0.12, 0x80909d);
      for (let j = 0; j < 13; j++)
        pane(
          x + i * 0.85,
          1.67 + j * 0.95,
          z - 2.704,
          0.59,
          0.07,
          true,
          "home",
        );
    }
    for (let i = 0; i < 8; i++) {
      const a = x - 2.8 + i * 0.8;
      pane(a, 1, z + 2.62, 0.69, 0.08, true, "market");
      for (let j = 0; j < 7; j++) {
        const y = 2.05 + j * 1.72,
          c = bands[j][i];
        for (const offset of [-0.17, 0.17])
          box(a, y + offset, z + 2.62, 0.59, 0.36, 0.08, 0x567693);
        pane(a, y, z + 2.67, 0.59, 0.08, true, "home");
        pane(a, y + 0.85, z + 2.62, 0.727, 0.08, true, "home");
        for (const s of [-1, 1]) {
          box(a + s * 0.345, y, z + 2.78, 0.11, 1.18, 0.36, c);
          box(
            a,
            y + s * 0.535,
            z + 2.78,
            0.61,
            0.11,
            0.36,
            s === 1 ? c : bands[j][(i + 1) % 8],
          );
        }
        box(a, y, z + 2.732, 0.6, 0.036, 0.045, ink);
      }
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const b = z + (i - 2.5) * 0.86;
        for (let j = 0; j < 7; j++) {
          const y = 2.32 + j * 1.72;
          box(
            x + s * 3.209,
            y,
            b,
            0.05,
            1.72,
            0.86,
            i === 5
              ? bands[j][s === 1 ? 7 : 0]
              : (i + j) % 2
                ? 0x637380
                : 0xb9cbd1,
          );
          box(x + s * 3.25, y, b, 0.06, 1.72, 0.37, ink);
        }
      }
    }
    box(x, 1.46, z + 3.09, 5.3, 0.16, 1.04, ink);
    glow(x, 1.37, z + 3.58, 5.15, 0.06, 0.06, 0xffdf88);
    sign(x, 1.52, z + 3.64, 2.65, 0.51, "Le Germain", "#142535", "#fff7db");
    box(x, 13.65, z, 6.66, 0.21, 5.49, trim);
    glow(x, 13.51, z + 2.74, 6.28, 0.06, 0.08, 0xffedc1);
    box(x, 14.94, z, 6.47, 2.4, 5.25, 0x77afb9);
    for (const s of [-1, 1]) {
      for (let i = -5; i <= 5; i++)
        box(x + i * 0.64, 14.94, z + s * 2.65, 0.065, 2.4, 0.08, metal);
      for (let i = -4; i <= 4; i++)
        box(x + s * 3.25, 14.94, z + i * 0.65, 0.08, 2.4, 0.065, metal);
    }
    for (const y of [13.83, 14.97, 16.12])
      box(x, y, z, 6.58, 0.11, 5.39, metal);
    box(x, 16.31, z - 0.62, 3.55, 0.39, 2.1, slate);
  }

  function palais(x, z) {
    const panels = [
      0x0094d0, 0x00b9bf, 0x87c548, 0xffce18, 0xff9434, 0xd51e74, 0xd51e74,
      0x735bc0, 0x189ad1, 0x30c8be, 0xffc012, 0xf33a72, 0xe62e48, 0xffbb18,
      0x97ce4a, 0x00aebd,
    ];
    box(x, 2.25, z - 0.7, 8.9, 4.1, 5.95, 0xb4c7ce);
    box(x, 0.79, z + 2.49, 8.84, 1.14, 0.54, glass);
    for (let i = -5; i <= 5; i++) {
      pane(x + i * 0.78, 0.83, z + 2.78, 0.69, 0.07, true, "market");
      if (i % 2 === 0) cyl(x + i * 0.78, 0.83, z + 3.41, 0.145, 1.12, trim);
    }
    box(x, 1.38, z + 2.93, 9.28, 0.16, 1.84, slate);
    sign(
      x,
      1.45,
      z + 3.87,
      5.75,
      0.51,
      "Palais des congrès de Montréal",
      "#1f3442",
      "#fcfdfc",
    );
    glow(x, 1.28, z + 3.71, 9.01, 0.055, 0.06, 0xffedbd);
    const curtain = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshBasicMaterial(),
      120,
    );
    const tint = new T.Color();
    let n = 0;
    for (const side of [0, -1, 1]) {
      const count = side ? 7 : 16;
      for (let i = 0; i < count; i++) {
        const a = x + (side ? side * 4.56 : (i - 7.5) * 0.57),
          b = z + (side ? 3.415 - i * 0.57 : 3.7);
        const color = panels[(side ? i * 3 + (side > 0 ? 5 : 1) : i) % 16];
        for (let j = 0; j < 4; j++) {
          temp.position.set(a, 1.83 + 0.74 * j, b);
          temp.rotation.set(0, 0, 0);
          temp.scale.set(side ? 0.08 : 0.55, 0.72, side ? 0.55 : 0.08);
          temp.updateMatrix();
          curtain.setMatrixAt(n, temp.matrix);
          curtain.setColorAt(
            n++,
            tint.set(color).multiplyScalar([0.67, 1, 0.82, 1.12][j]),
          );
        }
        box(a, 2.94, b, side ? 0.06 : 0.57, 2.97, side ? 0.57 : 0.06, metal);
        box(
          a + (side ? 0 : -0.275),
          2.94,
          b + (side ? -0.275 : 0),
          side ? 0.14 : 0.034,
          2.97,
          side ? 0.034 : 0.14,
          slate,
        );
      }
    }
    world.add(curtain);
    attractions.push((t, day) =>
      curtain.material.color.setScalar(0.69 + 0.31 * day),
    );
    box(x, 4.48, z, 9.32, 0.17, 7.71, trim);
    box(x, 4.59, z, 8.97, 0.09, 7.34, 0x92a7ac);
    box(x, 4.75, z - 1.19, 7.4, 0.3, 3.63, 0x77a67e);
    for (let i = -3; i <= 3; i++)
      box(x + i, 4.76, z + 1.92, 0.84, 0.35, 1.53, 0xcadce1);
    stairs(x, z + 4.64, 5.1, 0.35, 1.74, 3);
  }

  function mill(x, z) {
    const brick = 0xac6147;
    box(x, 2.67, z - 1.51, 7.59, 4.88, 3.95, brick);
    box(x, 5.13, z - 1.51, 7.86, 0.24, 4.19, stone);
    for (let i = 0; i < 6; i++) {
      const a = x + (i - 2.5) * 1.24;
      for (const b of [0.83, 2.04]) {
        cyl(a, 2.49, z + b, 1.31, 4.62, 0xe3ceb0);
        cyl(a, 4.77, z + b, 1.36, 0.14, stone);
      }
      for (let j = 0; j < 3; j++)
        pane(a, 1.3 + j * 1.25, z - 3.51, 0.83, 0.1, false, "office");
    }
    box(x, 5.04, z + 1.4, 7.62, 0.52, 1.09, stone);
    box(x - 2.71, 5.69, z - 1.38, 1.87, 1.42, 2.88, brick);
    for (let i = -3; i <= 3; i++) {
      const a = x + i * 1.1;
      beam([a, 5.3, z + 1.5], [a, 9.24, z + 1.5], 0.07, slate);
      beam([a, 5.2, z - 1.39], [a, 9.18, z + 1.5], 0.075, slate);
    }
    for (let i = 0; i < 3; i++) {
      const y = 8.57 - i * 1.29;
      for (const s of [-1, 1])
        box(x, y + s * 0.56, z + 1.5, 6.86, 0.068, 0.085, slate);
      sign(
        x,
        y,
        z + 1.58,
        [6.98, 4.39, 5.95][i],
        1.59,
        ["FARINE", "FIVE", "ROSES"][i],
        "transparent",
        "#ff292b",
      );
    }
  }

  function laRonde(x, z) {
    const blue = 0x164b85,
      red = 0xec3934,
      yellow = 0xffc421;
    const count = 144,
      track = [],
      clock = [0],
      distance = [0],
      tau = 2 * Math.PI;
    for (let i = 0; i <= count; i++) {
      const a = (tau * i) / count;
      const hill = (peak, k) => Math.exp(k * (Math.cos(a - peak) - 1));
      const y =
        1.23 +
        5.57 * hill(4.11, 4.4) +
        2.8 * hill(5.96, 6) +
        1.89 * hill(1.58, 5);
      const point = (r) => [
        x + (4.04 + r) * Math.cos(a),
        y,
        z + (3.36 + r) * Math.sin(a),
      ];
      const p = new T.Vector3(...point(0));
      track.push(p);
      if (i) {
        const prev = track[i - 1],
          lift = a > 2.64 && a < 4.11;
        const speed = lift
          ? 2.9
          : Math.sqrt(8.41 + 19.62 * Math.max(0, 6.8 - (p.y + prev.y) / 2));
        const ds = p.distanceTo(prev);
        distance.push(distance[i - 1] + ds);
        clock.push(clock[i - 1] + ds / speed);
        beam(prev.toArray(), p.toArray(), 0.16, red);
        beam(
          [prev.x, prev.y - 0.085, prev.z],
          [p.x, p.y - 0.085, p.z],
          0.084,
          0xff4f19,
          true,
        );
        for (const side of [-1, 1]) {
          const edge = (j) => [
            track[j].x + 0.23 * side * Math.cos((tau * j) / count),
            track[j].y + 0.09,
            track[j].z + 0.23 * side * Math.sin((tau * j) / count),
          ];
          beam(edge(i - 1), edge(i), 0.088, yellow);
        }
        if (i % 2 === 0) {
          beam(point(-0.27), point(0.27), 0.086, red);
          const [gx, gy, gz] = point(0.31);
          glow(gx, gy, gz, 0.11, 0.105, 0.11, 0xffe39b);
        }
        if (i % 6 === 0) {
          cyl(p.x, (y + 0.24) / 2, p.z, 0.16, y - 0.24, blue);
          cyl(p.x, 0.36, p.z, 0.37, 0.24, stone);
          if (y > 2.8) {
            const foot = point(-0.94);
            foot[1] = 0.3;
            beam(foot, p.toArray(), 0.12, blue);
          }
          glow(p.x, y - 0.15, p.z, 0.22, 0.12, 0.22, 0xffbf52);
        }
      }
    }

    const train = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshStandardMaterial(),
      15,
    );
    train.frustumCulled = false;
    train.material.emissive.set(0x511808);
    world.add(train);
    for (let i = 0; i < 15; i++)
      train.setColorAt(i, new T.Color([0xff4d24, 0xffe42c, 0x142749][i % 3]));
    const a = x - 0.41,
      b = z + 0.16;
    cyl(a, 4.77, b, 0.51, 8.9, trim);
    for (let j = 0; j < 4; j++) {
      const dx = 0.29 * Math.cos((j * Math.PI) / 2),
        dz = 0.29 * Math.sin((j * Math.PI) / 2);
      box(a + dx, 4.77, b + dz, 0.13, 8.9, 0.13, red);
      for (let k = 0; k < 12; k++)
        glow(
          a + 1.24 * dx,
          1.24 + k * 0.66,
          b + 1.24 * dz,
          0.085,
          0.33,
          0.085,
          k % 2 ? 0xff3733 : 0xffca45,
        );
    }
    cyl(a, 9.32, b, 0.94, 0.48, red);
    glow(a, 9.63, b, 0.66, 0.22, 0.66, 0xffdf57);
    const ride = new T.Group();
    world.add(ride);
    for (const [r, h, y, c] of [
      [0.88, 0.25, 0, red],
      [0.78, 0.38, 0.27, blue],
      [0.85, 0.1, 0.53, yellow],
    ]) {
      const ring = new T.Mesh(
        new T.CylinderGeometry(r, r, h, 12),
        new T.MeshStandardMaterial({
          color: c,
          emissive: y === 0.53 ? 0xffa82c : 0x160612,
        }),
      );
      ring.position.y = y;
      ride.add(ring);
    }
    box(x + 1.59, 0.76, z + 0.25, 1.83, 0.99, 2.41, 0xf4b55b);
    cap(x + 1.59, 1.79, z + 0.25, 2.23, 1.16, 2.83, red);
    for (const s of [-1, 1]) tree(x + s * 2.07, z - 1.55, 0.55);
    const seats = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshStandardMaterial({ color: 0xffbc19, emissive: 0x451f03 }),
      12,
    );
    for (let i = 0; i < 12; i++) {
      const theta = (tau * i) / 12;
      temp.rotation.set(0, theta, 0);
      temp.scale.set(0.32, 0.21, 0.32);
      temp.position.set(0.85 * Math.sin(theta), 0.04, 0.85 * Math.cos(theta));
      temp.updateMatrix();
      seats.setMatrixAt(i, temp.matrix);
    }
    ride.add(seats);
    const pos = new T.Vector3(),
      dir = new T.Vector3(),
      offset = new T.Vector3();
    attractions.push((t) => {
      const elapsed = Math.min(14, Math.max(0, t - 8));
      const cycle = (elapsed / 1.4) % 1;
      const fall = Math.min(1, Math.max(0, (cycle - 0.69) / 0.23));
      const drop = fall < 0.8 ? 1.25 * fall * fall : 1 - 5 * (1 - fall) ** 2;
      const height = T.MathUtils.smoothstep(cycle, 0, 0.57) - drop;
      ride.position.set(a, 0.67 + 7.72 * height, b);
      ride.rotation.y = tau * cycle;
      const time = ((elapsed % 2) * clock[count]) / 2;
      let k = 1;
      while (k < count && clock[k] < time) k++;
      const lead =
        distance[k - 1] +
        ((distance[k] - distance[k - 1]) * (time - clock[k - 1])) /
          (clock[k] - clock[k - 1]);
      for (let i = 0; i < 5; i++) {
        const d = (lead + distance[count] - 0.52 * i) % distance[count];
        let j = 1;
        while (j < count && distance[j] < d) j++;
        pos.lerpVectors(
          track[j - 1],
          track[j],
          (d - distance[j - 1]) / (distance[j] - distance[j - 1]),
        );
        dir.subVectors(track[j], track[j - 1]);
        temp.rotation.set(
          0,
          -Math.atan2(dir.z, dir.x),
          Math.atan2(dir.y, Math.hypot(dir.x, dir.z)),
          "YXZ",
        );
        for (let m = 0; m < 3; m++) {
          temp.position
            .copy(pos)
            .add(
              offset
                .set(0, 0.255 + 0.139 * m, 0)
                .applyQuaternion(temp.quaternion),
            );
          if (m === 0) temp.scale.set(0.48, 0.23, 0.61);
          else if (m === 1) temp.scale.set(0.48, 0.089, 0.62);
          else temp.scale.set(0.27, 0.22, 0.44);
          temp.updateMatrix();
          train.setMatrixAt(i * 3 + m, temp.matrix);
        }
      }
      train.instanceMatrix.needsUpdate = true;
    });
  }

  hill();
  return {
    germain,
    palais,
    laRonde,
    mill,
    waterfront,
    oratory,
    notreDame,
    campus,
    mila,
    triplex,
    downtown,
    oldPort,
    habitat,
    dome,
    stadium,
  };
}
