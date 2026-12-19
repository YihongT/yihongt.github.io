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
  function sign(x, y, z, w, h, label, bg, fg, yaw = 0) {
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
    mesh.rotation.y = yaw;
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
  function cupola(x, z) {
    const bronze = 0x775348,
      copper = 0x72ae90;
    for (const [y, w, h, c] of [
      [5.58, 2, 0.92, bronze],
      [5.98, 2.29, 0.17, metal],
      [6.6, 2, 1.12, bronze],
      [7.21, 2.3, 0.18, metal],
      [7.42, 2, 0.27, bronze],
      [7.59, 2.1, 0.09, trim],
    ]) {
      const tier = new T.Mesh(
        new T.CylinderGeometry(w / 2, w / 2, h, 8),
        new T.MeshStandardMaterial({ color: c }),
      );
      tier.position.set(x, y, z);
      tier.rotation.y = Math.PI / 8;
      world.add(tier);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const windowPart = (y, r, w, h, c) =>
        box(x + Math.sin(a) * r, y, z + Math.cos(a) * r, w, h, 0.052, c, a);
      windowPart(6.61, 0.93, 0.53, 0.92, stone);
      windowPart(6.61, 0.96, 0.41, 0.81, glass);
      windowPart(6.61, 1, 0.033, 0.83, trim);
      windowPart(6.61, 1, 0.43, 0.045, trim);
      glow(
        x + Math.sin(a) * 0.991,
        6.28,
        z + Math.cos(a) * 0.991,
        0.35,
        0.082,
        0.04,
        0xffdd88,
        a,
      );
    }
    orb(x, 7.6, z, 2.06, 1.82, 2.06, copper);
    cyl(x, 9.94, z, 0.085, 3.13, trim);
    orb(x, 11.54, z, 0.17, 0.17, 0.17, 0xeab34a);
    const cloth = document.createElement("canvas");
    cloth.width = 600;
    cloth.height = 360;
    const ctx = cloth.getContext("2d"),
      red = "#d30737";
    ctx.fillStyle = "#fffdf5";
    ctx.fillRect(0, 0, 600, 360);
    ctx.fillStyle = red;
    ctx.fill(
      new Path2D("M0 0H600V184L500 140 400 184 300 140 200 184 100 140 0 184Z"),
    );
    const bird = new Path2D(
      "M-81 -18L-59 -21Q-45 -50 -21 -26L-1 -14L70 -57L34 -10L76 -29L41 6L76 46L7 23L-31 57L-19 21Q-45 16 -51 -6Z",
    );
    for (const a of [100, 300, 500]) {
      ctx.save();
      ctx.translate(a, 255);
      ctx.fill(bird);
      ctx.restore();
    }
    ctx.fillStyle = "#fffdf5";
    for (const x of [100, 500]) {
      ctx.save();
      ctx.translate(x, 71);
      ctx.fill(
        new Path2D(
          "M-46 -23L-25 -4L-16 -15L0 -35L16 -15L25 -4L46 -23L32 17H-32ZM-32 22H32V32H-32Z",
        ),
      );
      ctx.restore();
    }
    ctx.fill(
      new Path2D(
        "M234 29Q266 18 300 35Q334 18 366 29V118Q334 107 300 124Q266 107 234 118Z",
      ),
    );
    ctx.fillStyle = "#775348";
    ctx.fillRect(298, 35, 4, 87);
    for (const a of [247, 313])
      for (let j = 0; j < 4; j++) ctx.fillRect(a, 46 + j * 15, 40, 4);
    const map = new T.CanvasTexture(cloth);
    map.colorSpace = T.SRGBColorSpace;
    const cols = 28,
      rows = 6;
    const fabric = new T.PlaneGeometry(3.14, 1.87, cols, rows);
    const flag = new T.Mesh(
      fabric,
      new T.MeshStandardMaterial({
        map,
        side: 2,
        emissiveMap: map,
        emissive: 0x777777,
      }),
    );
    flag.position.set(x + 0.045, 11.37, z);
    flag.frustumCulled = false;
    world.add(flag);
    const points = fabric.attributes.position;
    attractions.push((t) => {
      const phase = t * 4 * Math.PI;
      for (let j = 0; j <= rows; j++) {
        const v = j / rows;
        let a = 0,
          b = 0;
        for (let i = 0; i <= cols; i++) {
          const u = i / cols;
          const curl =
            (0.28 + 0.28 * u) * Math.sin(8 * u - phase + v * 0.55) +
            0.13 * Math.sin(14 * u - 1.5 * phase + v);
          if (i) {
            a += (3.14 / cols) * Math.cos(curl);
            b += (3.14 / cols) * Math.sin(curl);
          }
          points.setXYZ(
            j * (cols + 1) + i,
            a,
            -1.87 * v + u * (0.128 * Math.sin(7 * u - phase) - 0.26),
            b,
          );
        }
      }
      points.needsUpdate = true;
      fabric.computeVertexNormals();
    });
  }

  function atwater(x, z) {
    const brick = 0xb77548,
      dark = 0x684b39;
    const tx = x - 2.55,
      tz = z - 0.8;
    box(x, 1.84, z - 1.25, 8.45, 3.19, 4.65, brick);
    for (const side of [-1, 1]) {
      for (let i = -4; i <= 4; i++) {
        const a = x + 0.91 * i;
        for (const y of [1.12, 2.54])
          pane(a, y, z - 1.25 + side * 2.35, 0.69, 0.08, false, "market");
        box(a + 0.43, 1.89, z - 1.25 + side * 2.37, 0.12, 3.17, 0.13, stone);
      }
      for (let j = 0; j < 4; j++)
        pane(
          x + side * 4.24,
          2.55,
          z - 2.99 + j * 1.14,
          0.08,
          0.75,
          false,
          "market",
        );
    }
    box(x, 3.51, z - 1.25, 8.63, 0.2, 4.92, stone);
    box(x, 3.69, z - 1.25, 8.34, 0.22, 4.69, slate);
    box(x, 3.99, z - 1.25, 7.62, 0.41, 1.73, 0x9db2ac);
    box(tx, 4.3, tz, 2.41, 8.08, 2.48, brick);
    for (const s of [-1, 1]) {
      for (const r of [-1, 1]) {
        box(tx + s * 1.1, 6.41, tz + r * 1.11, 0.33, 5.32, 0.34, stone);
        box(tx + s * 0.71, 6.15, tz + r * 1.27, 0.14, 4.58, 0.18, dark);
      }
      for (const k of [-0.36, 0, 0.36]) {
        box(tx + k, 5.15, tz + s * 1.25, 0.2, 2.5, 0.1, glass);
        box(tx + s * 1.23, 5.15, tz + k, 0.1, 2.5, 0.2, glass);
      }
    }
    box(tx, 8.51, tz, 2.43, 0.32, 2.47, stone);
    box(tx, 8.89, tz, 1.86, 0.43, 1.91, brick);
    box(tx, 9.17, tz, 1.98, 0.16, 2.04, stone);
    box(tx, 9.42, tz, 1.44, 0.35, 1.44, dark);
    const clockZ = tz + 1.31,
      clockY = 7.44;
    orb(tx, clockY, clockZ, 1.55, 1.55, 0.15, slate);
    orb(tx, clockY, clockZ + 0.07, 1.36, 1.36, 0.12, trim);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      box(
        tx + 0.58 * Math.sin(a),
        clockY + 0.58 * Math.cos(a),
        clockZ + 0.135,
        0.068,
        0.07,
        0.04,
        dark,
      );
    }
    for (const [period, length] of [
      [1, 0.53],
      [12, 0.39],
    ]) {
      const hand = new T.Mesh(
        new T.BoxGeometry(0.075, length, 0.054).translate(0, length / 2, 0),
        new T.MeshBasicMaterial({ color: 0x1a2936 }),
      );
      hand.position.set(tx, clockY, clockZ + 0.18);
      world.add(hand);
      attractions.push((t) => (hand.rotation.z = (-Math.PI * 2 * t) / period));
    }
    sign(
      x + 1.17,
      3.31,
      z + 1.29,
      5,
      0.78,
      "MARCHÉ ATWATER",
      "#403a31",
      "#fff9e5",
    );
    const goods = [0xf46634, 0x8bc83e, 0xffce37, 0xd32b37, 0x9f5082];
    for (let j = 0; j < 5; j++) {
      const a = x + (j - 2) * 1.56;
      box(a, 0.69, z + 2.66, 1.41, 0.77, 1.21, 0x995735);
      for (const s of [-1, 1])
        cyl(a + s * 0.705, 1.26, z + 2.93, 0.07, 1.94, metal);
      for (let i = -2; i <= 2; i++) {
        box(
          a + i * 0.309,
          2.18,
          z + 2.33,
          0.31,
          0.14,
          2.16,
          i % 2 ? trim : 0x16825f,
        );
        box(
          a + i * 0.309,
          2.02,
          z + 3.37,
          0.31,
          0.25,
          0.13,
          i % 2 ? trim : 0x16825f,
        );
        for (let k = 0; k < 3; k++)
          orb(
            a + i * 0.26,
            1.12,
            z + 2.65 + 0.27 * k,
            0.33,
            0.33,
            0.33,
            goods[(j + (i > 0 ? 1 : 0)) % 5],
          );
      }
      glow(a, 2.07, z + 2.52, 0.85, 0.06, 0.1, 0xffe79a);
    }
  }

  function esplanade(x, z) {
    const silver = 0xd5e4ee;
    tower(x, z - 2.29, 6.41, 9.15, 3.93, 0x87a8b3, true, "office");
    for (const s of [-1, 1]) {
      tower(x + 3.24 * s, z + 1.76, 2.3, 6.19, 4.31, stone, false, "office");
      box(x + 3.24 * s, 5.57, z + 1.76, 2.38, 0.54, 4.42, glass);
      box(x + 3.24 * s, 6.24, z + 1.76, 2.46, 0.33, 4.49, trim);
    }
    box(x, 0.45, z + 1.71, 4.12, 0.37, 3.8, stone);
    box(x, 1.56, z - 0.23, 3.86, 1.84, 0.11, glass);
    for (let i = -2; i <= 2; i++)
      box(x + i * 0.71, 1.56, z - 0.16, 0.05, 1.84, 0.11, trim);
    box(x, 2.61, z + 0.07, 4.09, 0.15, 0.88, slate);
    glow(x, 2.5, z + 0.42, 3.98, 0.082, 0.095, 0xffe8c7);
    for (const s of [-1, 1]) {
      box(x + s * 1.54, 0.78, z + 1.85, 0.76, 0.34, 2.58, slate);
      for (let j = 0; j < 4; j++)
        orb(x + s * 1.54, 1, z + 0.87 + j * 0.66, 0.76, 0.6, 0.77, 0x528758);
    }
    for (let i = 0; i < 4; i++)
      box(x, 0.648, z + 0.69 + 0.6 * i, 2.25, 0.023, 0.046, slate);
    stairs(x, z + 4.66, 4.15, 0.64, 1.26, 5);
    const r = 2.25,
      front = z + 4.08;
    const pt = (i, r, d) => [
      x + r * Math.cos((i * Math.PI) / 32),
      3.64 + r * Math.sin((i * Math.PI) / 32),
      front + d,
    ];
    for (let i = 0; i < 64; i++) {
      beam(pt(i, r, 0), pt(i + 1, r, 0), 0.202, silver);
      beam(
        pt(i, r - 0.075, 0.093),
        pt(i + 1, r - 0.075, 0.093),
        0.082,
        0xffffda,
        true,
      );
    }
    for (const s of [-1, 1]) {
      beam(
        [x + s * 1.59, 5.23, front],
        [x + s * 2.35, 6.15, z + 3.9],
        0.05,
        slate,
      );
      beam(
        [x + s * 1.59, 2.05, front],
        [x + s * 2.35, 1.19, z + 3.9],
        0.05,
        slate,
      );
    }
  }

  function udem(x, z) {
    const buff = 0xe6bf87,
      light = 0xffe0ae,
      blue = 0x359bff;
    box(x, 0.29, z, 9.3, 0.15, 9.2, 0x8bb872);
    box(x, 0.39, z - 2, 2, 0.09, 5, stone);
    for (const s of [-1, 1]) {
      tower(x + s * 3.49, z - 0.65, 2.05, 4.64, 6.69, buff, false, "school");
      box(x + s * 3.47, 4.97, z - 0.65, 2.25, 0.21, 6.82, light);
      box(x + s * 3.47, 5.1, z - 0.65, 2.04, 0.11, 6.51, slate);
    }
    tower(x, z + 1.68, 5.13, 5.48, 3.48, buff, false, "school");
    for (let i = -3; i <= 3; i++) {
      box(x + i * 0.79, 3.13, z - 0.127, 0.17, 5.4, 0.24, light);
      glow(x + i * 0.79, 5.1, z - 0.26, 0.073, 1.2, 0.068, blue);
    }
    for (let i = 0; i < 5; i++)
      box(
        x,
        0.38 + i * 0.04,
        z - 1.42 + i * 0.25,
        3.69,
        0.31 + i * 0.08,
        0.26,
        stone,
      );
    box(x, 1.24, z - 0.28, 1.27, 1.33, 0.14, glass);
    box(x, 1.99, z - 0.5, 2.21, 0.14, 0.84, stone);
    sign(x, 2.6, z - 0.29, 2.34, 0.84, "UdeM", "#0953a0", "#ffffff", Math.PI);
    box(x, 9.93, z + 1.57, 2.09, 7.54, 2.09, buff);
    for (const s of [-1, 1]) {
      for (let k = -1; k <= 1; k++) {
        const a = x + k * 0.66,
          b = z + 1.57 + k * 0.66;
        box(a, 9.65, z + 1.57 + s * 1.05, 0.35, 7.34, 0.09, slate);
        box(x + s * 1.05, 9.65, b, 0.09, 7.34, 0.35, slate);
        for (const [y, c] of [
          [7.01, blue],
          [12.39, 0xffdf91],
        ]) {
          glow(a + 0.22, y, z + 1.57 + s * 1.116, 0.13, 1.9, 0.08, c);
          glow(x + s * 1.116, y, b + 0.22, 0.08, 1.9, 0.13, c);
        }
        box(a, 14.68, z + 1.57 + s * 0.926, 0.31, 1.15, 0.11, glass);
        box(x + s * 0.926, 14.68, b, 0.11, 1.15, 0.31, glass);
      }
    }
    box(x, 13.61, z + 1.57, 2.22, 0.26, 2.22, stone);
    box(x, 14.68, z + 1.57, 1.8, 1.38, 1.8, light);
    box(x, 15.4, z + 1.57, 2.02, 0.16, 2.02, stone);
    orb(x, 15.44, z + 1.57, 1.8, 1.26, 1.8, 0x475357);
    cyl(x, 16.34, z + 1.57, 0.07, 0.72, slate);
  }

  function champlain(x) {
    const ice = 0xe6edf8,
      rail = 0x3b4e64,
      lime = 0x88ca38;
    for (const s of [-1, 1]) {
      const a = x + s * 1.76;
      beam([a, -0.78, 11.47], [x + s * 0.92, 10.45, 11.47], 0.43, ice);
      for (const edge of [-1, 1])
        beam(
          [a, 0.23, 11.47 + edge * 0.225],
          [x + s * 0.92, 10.45, 11.47 + edge * 0.225],
          0.088,
          0x70cfff,
          true,
        );
      for (let i = 0; i < 10; i++) {
        for (const dir of [-1, 1]) {
          const endZ = dir < 0 ? 10.4 - i * 0.66 : 12.62 + i * 1.07;
          beam(
            [x + s * (1.27 - 0.036 * i), 5.64 + i * 0.51, 11.47],
            [x + s * 1.59, 0.26, endZ],
            0.049,
            0xd3e3ee,
          );
        }
      }
      for (const b of [4.1, 23.9]) {
        box(x + 1.06 * s, 1.04, b, 0.19, 2.1, 5.12, stone);
        box(x + 1.06 * s, 2.19, b, 0.88, 0.27, 5.08, ice);
        box(x + 1.43 * s, 2.88, b, 0.11, 1.34, 5, glass);
        for (const dz of [-2.36, 2.36])
          box(x + 1.37 * s, 3.1, b + dz, 0.12, 1.94, 0.11, rail);
        box(x + 0.9 * s, 4.02, b, 1.51, 0.15, 5.07, metal);
        glow(x + 0.88 * s, 3.91, b, 0.18, 0.07, 4.62, 0xfff6de);
      }
      box(x + 0.29 * s, 2.29, 14, 0.081, 0.12, 25.1, rail);
      glow(x + 0.59 * s, 2.09, 14, 0.06, 0.07, 24.88, 0x98dcff);
    }
    for (const b of [8.4, 11.47, 16.9, 19.66])
      box(x, 1.12, b, 0.25, 2.18, 0.49, stone);
    box(x, 1.98, 14, 1.19, 0.47, 25.27, 0xa8b7bb);
    box(x, 5.25, 11.47, 2.5, 0.46, 0.41, ice);
    for (let i = 0; i <= 55; i++)
      box(x, 2.23, 1.65 + i * 0.45, 1, 0.06, 0.12, stone);
    const cars = [];
    for (let i = -1; i <= 1; i++) {
      const b = i * 1.87;
      cars.push(
        [0, 2.83, b, 1.02, 0.89, 1.8, 0xfcfcf8],
        [0, 3.3, b, 0.99, 0.11, 1.8, slate],
        [0, 2.44, b, 0.83, 0.21, 1.74, rail],
        [0, 2.62, b, 1.05, 0.14, 1.82, lime],
      );
      for (const s of [-1, 1]) {
        cars.push(
          [s * 0.516, 2.98, b, 0.04, 0.36, 1.68, 0x122f47],
          [s * 0.54, 2.93, b, 0.056, 0.58, 0.29, lime],
        );
      }
      if (i)
        cars.push(
          [0, 2.97, b + i * 0.9, 1.03, 0.48, 0.074, 0x183745],
          [0, 2.58, b + i * 0.91, 1.04, 0.29, 0.07, lime],
        );
    }
    const train = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshBasicMaterial(),
      cars.length,
    );
    cars.forEach(([a, y, b, w, h, d, c], i) => {
      temp.rotation.set(0, 0, 0);
      temp.position.set(a, y, b);
      temp.scale.set(w, h, d);
      temp.updateMatrix();
      train.setMatrixAt(i, temp.matrix);
      train.setColorAt(i, new T.Color(c));
    });
    world.add(train);
    const front = new T.Mesh(
      new T.BoxGeometry(0.83, 0.077, 0.05),
      new T.MeshBasicMaterial({ color: 0xfff6bc }),
    );
    world.add(front);
    const nightLight = new T.Color(0xffe89f);
    const litWindows = new T.MeshBasicMaterial({ color: 0xffdf93 });
    const glazing = new T.InstancedMesh(new T.BoxGeometry(), litWindows, 12);
    for (let i = 0; i < 12; i++) {
      temp.position.set(
        (i % 2 ? 1 : -1) * 0.544,
        2.99,
        (Math.floor(i / 4) - 1) * 1.87 + (i % 4 < 2 ? -0.47 : 0.47),
      );
      temp.scale.set(0.031, 0.22, 0.47);
      temp.updateMatrix();
      glazing.setMatrixAt(i, temp.matrix);
    }
    train.add(glazing);
    attractions.push((t, day) => {
      const time = (t + 24 - 5) % 24;
      const active = time < 20;
      const phase = (time < 13 ? time / 1.3 : ((time - 13) * 6) / 7) % 2;
      train.material.color.setScalar(0.56 + 0.44 * day);
      glazing.visible = active;
      litWindows.color.set(0x182c47).lerp(nightLight, 1 - day);
      const direction = phase < 1 ? 1 : -1;
      const travel = T.MathUtils.smoothstep(phase % 1, 0.11, 0.89);
      train.position.set(
        x,
        0,
        active ? 14 + direction * (travel - 0.5) * 19.52 : 4.24,
      );
      front.position.set(x, 2.68, train.position.z + direction * 2.84);
      front.visible = active;
    });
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
    cupola(x, z - 1.76);
    box(x, 4.77, z + 0.83, 4.32, 0.24, 0.08, stone);
    glow(x, 4.49, z + 0.71, 4.12, 0.075, 0.066, 0xffd78c);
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
      esplanade(x, z);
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
    champlain(-24);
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
    atwater,
    udem,
    mila,
    triplex,
    downtown,
    oldPort,
    habitat,
    dome,
    stadium,
  };
}
