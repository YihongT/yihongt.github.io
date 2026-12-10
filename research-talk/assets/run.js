/* One run of Polyphonic Agents as an animation, drawn in the glyphs of the paper's Figure 4.
 *
 * Squares are orchestrators, open rings are workers, dots are candidates, rows are agent tracks and vertical bands
 * are migrations. The setting is the paper's main one: nine agent tracks in three groups, migration within each
 * group at every tenth of the shared budget and across groups at every quarter. The directions are those of one
 * run on martin (berth scheduling). The scenario is drawn, as Figure 4's is: the candidates come from a seeded
 * generator and the decisions follow the method's procedure, in which a track receives two or four migrants per
 * migration, applies its adoptions and combines at most one. 43% of the migrants are combined, the share the paper
 * reports for this setting, and 4% are adopted, the share of its analysis with four agent tracks. The budget starts to
 * move while the orchestrators assign directions, since their tokens count against the shared budget.
 *
 * After the finished run, a coda shows the setting scale (Section 5.5 of the paper): first in width, the number of
 * agent tracks, as the hierarchy gains a level (W = K^L with K = 3 and L = 3), then in depth, the number of rounds per
 * agent track, as the agent tracks run on and the view pulls back. To close, the whole run eases down into one point,
 * which becomes one node of a larger hierarchy, one level up, whose agent tracks branch out and run on. Wherever agent
 * tracks run, they meet at each migration: they slow into it, and stop where migrants are drawn until those land.
 *
 * The loop opens and ends on a title card, the name between two staves drawn in the run's own glyphs: the staves draw
 * back into the top orchestrator of the first frame, and at the end the name grows out of the closing title and the
 * staves draw in again, so the last frame is the first.
 *
 *   PolyphonicRun.draw(ctx, t, scale, theme)   paints the frame at t seconds, a pure function of t in [0, DURATION),
 *                                              in the 'dark' (default) or the 'light' palette
 *   PolyphonicRun.mount(canvas)                plays it in a canvas sized by CSS: in view only, a still under reduced
 *                                              motion, in the palette of the page's theme, which it follows live
 *   PolyphonicRun.theme(element)               the theme of the page at an element: 'light' or 'dark'
 *
 * The canvas is W x H units. Every length below is in these units and every time in seconds.
 */
(function (root) {
  'use strict';

  const W = 1200, H = 675;
  const SANS = '"IBM Plex Sans", "Helvetica Neue", Helvetica, Arial, sans-serif';
  const MONO = '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  const SERIF = '"IBM Plex Serif", Georgia, serif';   // the paper's title on the title card, as on the project page

  const clamp = (u) => Math.max(0, Math.min(1, u));
  const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
  const ramp = (t, t0, d) => ease((t - t0) / d);                               // 0 until t0, 1 from t0 + d
  const span = (t, t0, t1, d) => ramp(t, t0, d) * (1 - ramp(t, t1 - d, d));    // 1 from t0 to t1, faded over d

  // ---- colours: two palettes of the same drawing ------------------------------------------------------------------
  // Each group has three steps of one hue for its three agent tracks: teal, indigo and the ochre of the task
  // environment layer. The light palette steps down from the deep tones of the paper figures, and its third step of
  // each hue is the first step of the dark palette. On the dark ground a point of light has a white core, and the
  // short tail behind the front of a track brightens its line. On the light ground the core and the tail take a deep
  // tone of the hue (`cores`) inside a pale halo. `labels` colour the direction titles: the track colours, deepened
  // on the light ground where a step is too pale for text.
  //   glow     opacity of the wide underlay of a line of light
  //   halo     [radius, opacity] of the halo discs of a point of light, then `core` the radius of its core
  //   tail     [width, opacity] of each of the three strokes of the tail behind the front of a track
  //   trail    opacity of the trail behind a travelling migrant, relative to the dark palette
  //   top      [halo radius, halo opacity, core radius, core opacity] of the best candidate of a track so far
  //   best     [radius, opacity] of the halo discs of the run's best candidate, then `bestCore` its core
  const WHITE = '#ffffff';
  const PALETTES = {
    dark: {
      ground: '#0b1220', panel: '#0f1829', edge: '#1a2538', rule: '#3a4760',
      text: '#eef1f6', muted: '#93a0b5', slate: '#aeb8c9', band: WHITE, bandGain: 1, title: '#86c3b1',
      colors: ['#4aa68f', '#86c3b1', '#b0d9cc', '#828adf', '#a4abee', '#c6caf6', '#c9913d', '#deb672', '#edd5a8'],
      labels: null, cores: null,
      glow: 0.13, bloom: 0.32, halo: [[7, 0.16], [4, 0.45]], core: 1.9, tail: [1.5, 0.22], trail: 1,
      top: [6.2, 0.22, 1.7, 0.85], best: [[20, 0.06], [15, 0.08], [11, 0.14], [8, 0.24]], bestCore: 2.6,
    },
    light: {
      ground: '#ffffff', panel: '#f5f6f9', edge: '#e4e7ec', rule: '#98a2b3',
      text: '#101828', muted: '#475467', slate: '#667085', band: '#475467', bandGain: 0.7, title: '#005949',
      colors: ['#005949', '#13806a', '#4aa68f', '#2d2d8a', '#4f56c9', '#828adf', '#9a6418', '#b0731a', '#c9913d'],
      labels: ['#005949', '#13806a', '#2a836e', '#2d2d8a', '#4f56c9', '#5f66cc', '#9a6418', '#a06a1c', '#a06a1c'],
      cores: ['#003a30', '#0b5a4a', '#1f6f5c', '#1d1d5e', '#363c94', '#4f56c9', '#6b450f', '#7d5212', '#8a5a14'],
      glow: 0.1, bloom: 0.24, halo: [[8, 0.1], [4.6, 0.26]], core: 2.4, tail: [1.6, 0.3], trail: 0.55,
      top: [6.2, 0.18, 1.6, 0.9], best: [[20, 0.025], [15.5, 0.035], [11.5, 0.05], [8, 0.08]], bestCore: 2.4,
    },
  };
  const GROUND = { dark: PALETTES.dark.ground, light: PALETTES.light.ground };
  let P, GROUND_NOW, PANEL, EDGE, RULE, TEXT, MUTED, SLATE, COLORS, LABELS;
  const CORE = {};   // the core of a point of light, by the colour of its halo
  function use(theme) {
    P = PALETTES[theme === 'light' ? 'light' : 'dark'];
    ({ ground: GROUND_NOW, panel: PANEL, edge: EDGE, rule: RULE, text: TEXT, muted: MUTED, slate: SLATE, colors: COLORS } = P);
    LABELS = P.labels || COLORS;
    COLORS.forEach((c, k) => { CORE[c] = P.cores ? P.cores[k] : WHITE; });
    CORE[SLATE] = P.cores ? TEXT : WHITE;
  }
  use('dark');

  // ---- the run ---------------------------------------------------------------------------------------------------
  // The direction titles of one run on martin, as its orchestrators wrote them: three group directions, then the
  // three agent track directions of each group.
  const GROUPS = [
    { direction: ['Serial', 'construction'], tracks: ['Urgency insertion', 'Route regret', 'Spatial lanes'] },
    { direction: ['Ship', 'decomposition'], tracks: ['Route dynamic programming', 'Quay lane allocation', 'Conflict driven repair'] },
    { direction: ['Large-neighborhood', 'search'], tracks: ['Ship-route repair', 'Time-window repair', 'Port-conflict repair'] },
  ];
  // Migration points as shares of the budget: level 1 within a group, level 2 across groups. At 0.5 both coincide
  // and a track receives both sets of migrants in one migration.
  const POINTS = [0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.9].map((b) => (
    { b, l1: Math.round(b * 100) % 10 === 0, l2: Math.round(b * 100) % 25 === 0 }));
  // The upper orchestrators spend DIRECTIONS of the budget on the directions before the search starts. The paper puts
  // this cost at about 14k tokens per orchestrator. It is drawn larger, the smallest share the readout shows.
  const DIRECTIONS = 0.01;
  const EDGES = [DIRECTIONS, ...POINTS.map((p) => p.b), 1];   // interval i of the search runs from EDGES[i] to EDGES[i + 1]
  const PER_TENTH = 3, ROUND = 1;                    // candidates drawn per tenth of the budget, and per round
  const GATE = 11, ENTER = 0.25;                     // a migrant waits GATE short of a track and enters in ENTER seconds
  // The scenario, with agent tracks numbered 0 to 8 from the top. LEADERS: the track that holds the best candidate
  // of each group at the three level-2 migrations. ADOPTIONS: [point, receiving track, track of the migrant, and
  // whether the track also combines one of its other migrants], 8 of the 216 migrants. QUIET: [point, track] where
  // the orchestrator ignores every migrant. Everywhere else the orchestrator combines one migrant and ignores the
  // others. That makes 92 combined migrants of 216.
  const LEADERS = { 2: [1, 3, 6], 5: [0, 3, 6], 8: [2, 4, 8] };
  const ADOPTIONS = [[0, 8, 6], [2, 4, 1], [3, 2, 0, true], [4, 6, 8], [5, 7, 6, true], [6, 5, 3], [7, 0, 1], [10, 1, 2]];
  const QUIET = [[0, 1]];
  const WINNER = 8;                                  // the track that holds the best candidate at the end
  const SEED = 7;

  // ---- layout ----------------------------------------------------------------------------------------------------
  const X_TOP = 34, X_LABEL = 54, X_GROUP = 244, X_TRACK = 312, X_RING = 602, X0 = 622, X1 = 1164;
  const Y = Array.from({ length: 9 }, (_, k) => 150 + 40 * k + 28 * Math.floor(k / 3));
  const Y_HUD = 50, Y_AXIS = 588, Y_CAPTION = 648;
  // In the coda the hierarchy folds to the left (layout below). So the group panels, the budget axis and the levels of
  // the hierarchy are placed by LAY, the layout of the frame being drawn. During the run it holds the positions above.
  const X_LEAF = 410;   // the agent track orchestrators of the level the coda adds, before the hierarchy folds
  let LAY = { group: X_GROUP, track: X_TRACK, leaf: X_LEAF, ring: X_RING, x0: X0 };
  const panel = (g) => ({ x: LAY.ring - 18, y: Y[3 * g] - 22, w: X1 + 14 - (LAY.ring - 18), h: 124 });
  // The view. The first tenth of the budget is drawn large, so the first migration can be read. From there on the
  // view pulls back as the budget advances: the fronts of the tracks keep moving right, the run behind them is
  // compressed, and at the end the whole budget is in view. reached(b) is the share of the axis that the fronts have
  // reached at budget b. The glyphs shrink a little as the view pulls back.
  const reached = (b) => (b < 0.1 ? 5.6 * b : b < 0.25 ? 0.56 + 1.6 * (b - 0.1) : 0.8 + 0.2 * (b - 0.25) / 0.75);
  let zoom = 5.6, glyph = 1;
  const bx = (b) => X0 + b * zoom * (X1 - X0);       // where the budget share b is on screen in the current view

  // ---- time ------------------------------------------------------------------------------------------------------
  // The budget advances through interval i in PACE[i] seconds and holds at point i for HOLD[i] seconds. The first
  // level-1 migration and the first level-2 migration are held long enough to read. The rest is a time-lapse.
  const T_SEARCH = 3.2;
  const PACE = [2.3, 1.1, 0.6, 0.12, 0.2, 0.2, 0.2, 0.2, 0.12, 0.12, 0.2, 0.22];
  const HOLD = [4.4, 0.3, 1.9, 0.14, 0.14, 0.26, 0.14, 0.14, 0.2, 0.14, 0.14];
  const BEGIN = [], ARRIVE = [], LEAVE = [];
  let T_SPENT = T_SEARCH;
  PACE.forEach((pace, i) => {
    BEGIN[i] = T_SPENT; T_SPENT += pace;
    if (i < HOLD.length) { ARRIVE[i] = T_SPENT; T_SPENT += HOLD[i]; LEAVE[i] = T_SPENT; }
  });
  const T_IGNORE = ARRIVE[0] + 2.0, T_COMBINE = ARRIVE[0] + 2.7, T_ADOPT = ARRIVE[0] + 3.4;   // the three decisions
  const T_END = T_SPENT + 0.3;                       // the best candidate of the run lights up
  // Times from here on are the run's own, which starts after the title card: t = 0 is the first frame of the run.
  const RUN_STILL = 19;                              // the frame of the finished run, the poster

  // A run through its migrations: from t0 its budget advances from b0 to b1 through each migration point in turn.
  // At a point with a hold it slows to a stop, holds while its migrants travel, and starts again. At the others it
  // slows to `slow` of its mean speed as it reaches the point and speeds up as it leaves, so the motion stays one
  // sweep. `advance` is the time spent advancing over the whole run. front(t, lag) is an agent track's front: behind
  // the budget inside an interval by up to lag of the interval, and at the budget at every migration point, where the
  // agent tracks meet.
  function stepper(t0, b0, b1, points, advance) {
    const edges = [b0, ...points.map((m) => m.b), b1], times = [];
    const speed = [0, ...points.map((m) => (m.hold ? 0 : m.slow)), 0];   // at each edge, as a share of the mean speed
    // the share of an interval covered at u, leaving at speed v0 and arriving at speed v1 (a cubic Hermite curve)
    const shape = (u, v0, v1) => { u = clamp(u); return ((v0 + v1 - 2) * u + 3 - 2 * v0 - v1) * u * u + v0 * u; };
    let at = t0;
    for (let i = 0; i < edges.length - 1; i++) {
      const go = advance * (edges[i + 1] - edges[i]) / (b1 - b0), hold = i < points.length ? points[i].hold : 0;
      times.push({ start: at, arrive: at + go, leave: at + go + hold, v0: speed[i], v1: speed[i + 1] });
      at += go + hold;
    }
    const budget = (t) => {
      for (let i = 0; i < times.length; i++) {
        const s = times[i];
        if (t < s.arrive) return edges[i] + (edges[i + 1] - edges[i]) * shape((t - s.start) / (s.arrive - s.start), s.v0, s.v1);
        if (t < s.leave) return edges[i + 1];
      }
      return b1;
    };
    const front = (t, lag) => {
      const b = budget(t);
      let i = 0;
      while (i < edges.length - 2 && edges[i + 1] <= b) i++;
      const w = edges[i + 1] - edges[i], s = Math.sin(Math.PI * (b - edges[i]) / w);
      return b - lag * w * s * s;
    };
    return { times, budget, front, end: at };
  }

  // The coda: the finished run leaves the panels at C0 and a level of orchestrators grows from C_GROW. From C_SWEEP the
  // wider run spends the budget, slowing into each migration, until C_SWEPT. From C_DEEP the view pulls back for PULL
  // seconds while the agent tracks run DEPTH times as many rounds through the migrations of the deeper run, until
  // C_DEEPER. Its combinations are drawn: they land as the agent tracks leave each migration.
  const C0 = 19.1, C_GROW = C0 + 0.5, C_SWEEP = C0 + 1.9, DEPTH = 8, PULL = 1.25;
  const slow = (m) => (m.l2 ? 0.3 : 0.45);           // the speed at a migration: slower across groups than within
  const WIDE = stepper(C_SWEEP, 0, 1, POINTS.map((m) => ({ b: m.b, hold: 0, slow: slow(m) })), 1.8);
  const C_SWEPT = WIDE.end, C_DEEP = C_SWEPT + 0.2;
  const DEEP = stepper(C_DEEP + 0.3, 1, DEPTH, POINTS.filter((m) => DEPTH * m.b > 1).map((m) => ({ b: DEPTH * m.b, hold: 0, slow: slow(m) })), 2.5);
  const C_DEEPER = DEEP.end;
  // The close: from E0 the run of the coda eases down into one point of light, from E1 a new top orchestrator leads it
  // and two siblings, from E2 the larger hierarchy branches out to its agent tracks, from E3 their lanes sweep to the
  // right edge through their migrations as the coda's do, and stop once, at the half, until the migrants across the
  // groups and the runs have landed. From E4 the field dissolves. From JOIN the words "with Polyphonic Agents" join the
  // title, and by END they have become the title card again.
  const E0 = C_DEEPER + 0.3, E1 = E0 + 1.6, E2 = E1 + 0.7, E3 = E2 + 1;
  const LAST = stepper(E3, 0, 1, POINTS.map((m) => ({ b: m.b, hold: m.b === 0.5 ? 0.45 : 0, slow: slow(m) })), 2);
  const E4 = LAST.end + 0.1, JOIN = E3 + 1.4, END = E4 + 2;
  // The loop: the title card for OPEN seconds (held for CARD, then it gives way to the first frame of the run), the
  // run, and the close, which ends on the card. STILL is the finished run in the loop's time.
  const CARD = 0.9, OPEN = CARD + 1.2, DURATION = OPEN + END, STILL = OPEN + RUN_STILL;

  function budget(t) {   // the share of the budget spent at time t
    // The directions: the top orchestrator spends while its curves grow, then the three group orchestrators.
    if (t <= T_SEARCH) return DIRECTIONS * (0.25 * ramp(t, 0.25, 0.86) + 0.75 * ramp(t, 1.25, 0.76));
    for (let i = 0; i < PACE.length; i++) {
      if (t < BEGIN[i] + PACE[i]) return EDGES[i] + (EDGES[i + 1] - EDGES[i]) * ease((t - BEGIN[i]) / PACE[i]);
      if (i < HOLD.length && t < LEAVE[i]) return EDGES[i + 1];
    }
    return 1;
  }

  function rng(seed) {   // mulberry32
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let z = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
      return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = rng(SEED);

  // Each agent track runs at its own pace: inside an interval its front falls behind the budget by up to LAG of
  // the interval, and it meets the budget again at every migration point.
  const LAG = Y.map(() => 0.26 * rand());
  function front(k, t) {
    const b = budget(t);
    let i = 0;
    while (i < PACE.length - 1 && EDGES[i + 1] <= b) i++;
    const s = Math.sin(Math.PI * (b - EDGES[i]) / (EDGES[i + 1] - EDGES[i]));
    return b - LAG[k] * (EDGES[i + 1] - EDGES[i]) * s * s;
  }
  function reach(k, b) {   // the time at which the front of track k reaches b
    let lo = T_SEARCH, hi = T_SPENT;
    for (let n = 0; n < 40; n++) { const mid = (lo + hi) / 2; if (front(k, mid) >= b) hi = mid; else lo = mid; }
    return hi;
  }

  // ---- curves ----------------------------------------------------------------------------------------------------
  // A cubic curve is eight numbers. flow() leaves and arrives horizontally, as the curves of Figure 4 do.
  const flow = (x0, y0, x1, y1) => [x0, y0, (x0 + x1) / 2, y0, (x0 + x1) / 2, y1, x1, y1];
  function split(c, u) {
    const m = (a, b) => a + (b - a) * u;
    const ax = m(c[0], c[2]), ay = m(c[1], c[3]), px = m(c[2], c[4]), py = m(c[3], c[5]), cx = m(c[4], c[6]), cy = m(c[5], c[7]);
    const dx = m(ax, px), dy = m(ay, py), ex = m(px, cx), ey = m(py, cy), fx = m(dx, ex), fy = m(dy, ey);
    return [[c[0], c[1], ax, ay, dx, dy, fx, fy], [fx, fy, ex, ey, cx, cy, c[6], c[7]]];
  }
  const part = (c, u0, u1) => (u0 <= 0 ? split(c, u1)[0] : split(split(c, u0)[1], (u1 - u0) / (1 - u0))[0]);

  // ---- the candidates, the migrants and the decisions, generated once -----------------------------------------------
  const RUN = (function () {
    const tracks = Y.map((y, k) => ({ y, candidates: [], pieces: [{ b: 0, color: k, t: 0 }] }));
    const migrants = [], diamonds = [], color = Y.map((_, k) => k), best = [], ring = [];
    const listed = (list, i, r) => list.find((e) => e[0] === i && e[1] === r);
    for (let i = 0; i < PACE.length; i++) {
      const n = Math.max(1, Math.round((EDGES[i + 1] - EDGES[i]) * 10 * PER_TENTH));
      for (let k = 0; k < 9; k++) {
        // The candidate of this interval that ends as the track's best: the last one or the one before it. Before
        // the two migrations that are shown slowly it is the one before, so the migrants travel on longer curves.
        const last = Math.max(0, n - 1 - (i === 0 || i === 2 || rand() < 0.45 ? 1 : 0));
        // No new best in this interval: for the leaders before the first level-2 migration, so their migrants leave
        // from further back on long curves, and for the winner at the end, so its best candidate is not at the edge.
        const holds = (i === 2 && LEADERS[2].includes(k)) || (i === PACE.length - 1 && k === WINNER);
        for (let m = 0; m < n; m++) {
          const b = EDGES[i] + (m + 0.6 + 0.24 * (rand() - 0.5)) * (EDGES[i + 1] - EDGES[i]) / n;
          const c = { b, y: Y[k], k, t: reach(k, b), color: color[k], ring: m < ROUND ? ring[k] : undefined, until: 0 };
          if (!holds && (m === last || (m < last && rand() < 0.3))) {
            if (best[k]) best[k].until = Math.min(best[k].until, c.t);   // the track's best until a better one appears
            best[k] = c; c.until = Infinity;
          }
          tracks[k].candidates.push(c);
        }
        ring[k] = undefined;
      }
      if (i === HOLD.length) break;

      // The migration at point i. Every track receives the best candidate of each other track of its group
      // (level 1) and of each other group (level 2).
      const p = POINTS[i], from = color.slice();
      for (let r = 0; r < 9; r++) {
        const g = Math.floor(r / 3), sources = [];
        if (p.l1) [0, 1, 2].forEach((j) => { if (3 * g + j !== r) sources.push({ s: 3 * g + j, level: 1 }); });
        if (p.l2) [0, 1, 2].forEach((h) => { if (h !== g) sources.push({ s: LEADERS[i][h], level: 2 }); });
        const adopted = listed(ADOPTIONS, i, r), others = sources.filter((src) => !adopted || src.s !== adopted[2]);
        const combined = listed(QUIET, i, r) || (adopted && !adopted[3]) ? -1 : others[Math.floor(rand() * others.length)].s;
        const short = { '-1': 0, 1: 0 };
        sources.forEach((src) => {
          const decision = adopted && src.s === adopted[2] ? 'adopt' : src.s === combined ? 'combine' : 'ignore';
          const side = Y[src.s] < Y[r] ? -1 : 1;
          // The migrant leaves the best candidate of its track and arrives at the migration point on the receiving
          // track. An ignored migrant stops short of it, at an open circle on the band or just before it: `end` is
          // its offset from that point.
          const m = { point: i, level: src.level, from: src.s, to: r, decision, color: from[src.s], b0: best[src.s].b, y0: Y[src.s], b1: p.b, y1: Y[r] };
          m.end = decision === 'ignore' ? [-10 * short[side]++, GATE * side] : [0, 0];
          m.wait = 1;   // the share of its curve that the migrant travels before the decision
          if (i === 0) {          // the first level-1 migration: one decision after the other
            m.launch = ARRIVE[i] + 0.4 + 0.2 * rand(); m.travel = 0.9;
            m.decide = { ignore: T_IGNORE, combine: T_COMBINE, adopt: T_ADOPT }[decision];
          } else if (i === 2) {   // the first level-2 migration: one group after the other
            m.launch = ARRIVE[i] + 0.2 + 0.22 * Math.floor(src.s / 3) + 0.06 * rand(); m.travel = 0.7;
            m.decide = ARRIVE[i] + 1.5;
          } else {                // the time-lapse
            m.launch = ARRIVE[i] - 0.04 + 0.03 * rand(); m.travel = i === 1 ? 0.3 : 0.18;
            m.decide = m.launch + m.travel;
          }
          m.slow = i === 0 || i === 2;
          if (m.slow && decision !== 'ignore') {
            // It waits GATE short of the receiving track, where y(u) = y0 + (y1 - y0) (3 u^2 - 2 u^3) on its curve.
            let lo = 0, hi = 1;
            for (let j = 0; j < 30; j++) { const u = (lo + hi) / 2; if ((1 - 3 * u * u + 2 * u * u * u) * Math.abs(m.y1 - m.y0) > GATE) lo = u; else hi = u; }
            m.wait = lo;
          }
          m.land = m.decide + (m.wait < 1 ? ENTER : 0);   // when an admitted migrant is on the receiving track
          migrants.push(m);
          if (decision === 'adopt') {
            tracks[r].pieces.push({ b: p.b, color: m.color, t: m.land });
            color[r] = m.color;
            best[r].until = Math.min(best[r].until, m.land);
          }
        });
        // A combination pairs the combined migrant with the track's best candidate, after any adoption, for the
        // next round: a diamond in the colour of the track, edged in the colour of the migrant.
        const m = migrants.find((e) => e.point === i && e.to === r && e.decision === 'combine');
        if (m) { diamonds.push({ b: p.b, k: r, fill: color[r], edge: m.color, t: m.land }); ring[r] = m.color; }
      }
    }
    const tag = (decision, r) => migrants.find((m) => m.point === 0 && m.decision === decision && (r === undefined || m.to === r));
    return { tracks, migrants, diamonds, best: best[WINNER], tags: [tag('ignore', 1), tag('combine', 4), tag('adopt')] };
  })();

  // ---- the coda: the setting scales in width, then in depth -------------------------------------------------------
  // Width W is the number of agent tracks and depth D the number of rounds per agent track. The hierarchy gains a
  // level: each agent track orchestrator becomes a group orchestrator of three agent tracks, so with L = 3 levels of
  // upper orchestrators and K = 3 children each the run has W = K^L = 27 agent tracks (rows Y27, in the colour of the
  // agent track they come from). They spend the same budget, so each runs a third of the rounds of an agent track
  // above. Then the same agent tracks run DEPTH times as many rounds: the view pulls back until the wider run takes
  // the first DEPTH-th of the axis, the agent tracks run on to the right edge, and the migrations of the deeper run
  // pulse at its tenths and quarters. Candidates and decisions are drawn, from their own seed, and the share of
  // combined migrants is the run's.
  const PER_UNIT = 10;                               // candidates per agent track per budget of the wider run
  const Y27 = Array.from({ length: 27 }, (_, n) => panel(Math.floor(n / 9)).y + 15 + 37 * (Math.floor(n / 3) % 3) + 10 * (n % 3));
  const view = (t) => 1 / (1 + (DEPTH - 1) * ease((t - C_DEEP) / PULL));   // the share of the axis one wider run takes
  // The fold: as the direction labels fade, the hierarchy eases to one STEP between its levels, the spacing of its later
  // levels, which pulls it to the left. The group panels and the budget axis start further left with it, so the agent
  // tracks of the coda run longer. The easing is the camera's.
  const STEP = 68, FOLD = 0.8, mix = (a, b, u) => a + (b - a) * u;
  function layout(t) {
    const f = ease((t - C0 - 0.1) / FOLD), ring = mix(X_RING, X_TOP + 4 * STEP, f);
    return { group: mix(X_GROUP, X_TOP + STEP, f), track: mix(X_TRACK, X_TOP + 2 * STEP, f), leaf: mix(X_LEAF, X_TOP + 3 * STEP, f),
      ring, x0: ring + X0 - X_RING };
  }
  const CODA = (function () {
    const r = rng(SEED + 1), lag = Y27.map(() => 0.3 * r());
    const front = (n, t) => (t < C_DEEP ? WIDE : DEEP).front(t, lag[n]);   // in budgets of the wider run
    const when = (f, b) => {    // the time at which f(t) reaches b
      let lo = C_SWEEP, hi = C_DEEPER;
      for (let j = 0; j < 40; j++) { const mid = (lo + hi) / 2; if (f(mid) >= b) hi = mid; else lo = mid; }
      return hi;
    };
    // The migrations of the wider run at POINTS, and of the deeper run at its own tenths and quarters ahead of it. The
    // agent tracks arrive together at t and leave at end, when the combined migrants have landed.
    const bands = [...POINTS.map((m, i) => ({ ...m, deep: false, t: WIDE.times[i].arrive, end: WIDE.times[i].leave })),
      ...POINTS.filter((m) => DEPTH * m.b > 1).map((m, i) => ({ ...m, b: DEPTH * m.b, deep: true, t: DEEP.times[i].arrive, end: DEEP.times[i].leave }))];
    const lanes = Y27.map((y, n) => {
      const k = Math.floor(n / 3), g = Math.floor(n / 9), lane = { y, color: k, candidates: [], diamonds: [] };
      for (let m = 0; m < PER_UNIT * DEPTH; m++) {
        const b = (m + 0.5 + 0.6 * (r() - 0.5)) / PER_UNIT;
        lane.candidates.push({ b, t: when((t) => front(n, t), b) });
      }
      bands.forEach((m) => {   // a combination with a migrant from another agent track, at 43% of the migrations
        if (r() >= 0.43) return;
        const others = m.l2 ? [0, 1, 2].filter((h) => h !== g).map((h) => 3 * h + Math.floor(3 * r()))
          : [0, 1, 2].map((j) => 3 * g + j).filter((e) => e !== k);
        lane.diamonds.push({ b: m.b, deep: m.deep, edge: others[Math.floor(r() * others.length)], t: m.end });
      });
      return lane;
    });
    return { front, bands, lanes };
  })();

  // ---- the close: the run as one node of a larger hierarchy --------------------------------------------------------
  // The upper orchestrators reach "up to level L" (Figure 4a). The run of the coda eases down into one point, the
  // middle child of a new top orchestrator at XR: one more level, so K = 3 and L + 1 = 4 give W = 81 agent tracks,
  // each run of 27 in the colours of the coda's. The levels stand one STEP apart, as in the folded coda.
  const XR = X_TOP + STEP, C_FIX = C_DEEPER + 0.35;   // the frame of the coda that eases down
  const Y81 = (function () {   // rows: 4 px within a level-1 group, wider gaps between groups of each level up
    const ys = [];
    let y = 0;
    for (let n = 0; n < 81; n++) { if (n) y += n % 27 === 0 ? 26 : n % 9 === 0 ? 10 : n % 3 === 0 ? 6 : 4; ys.push(y); }
    return ys.map((v) => v + Y[4] - y / 2);
  })();
  const CLOSE = (function () {
    const r = rng(SEED + 2), centre = (a, n) => (Y81[a] + Y81[a + n - 1]) / 2;
    // The nodes of each level below the new top orchestrator: [x, y, parent index in the level above, size].
    const levels = [27, 9, 3, 1].map((n, j) => Array.from({ length: 81 / n }, (_, i) => (
      { x: XR + (j + 1) * STEP, y: centre(i * n, n), parent: Math.floor(i / 3), size: [8, 6, 4, 2][j] })));
    const lanes = Y81.map((y, n) => ({ y, color: Math.floor((n % 27) / 3), lag: 0.3 * r() }));
    // Migrations by level, rarer at each level up: within the smallest groups at every tenth, across them at every
    // quarter, across the groups of a run at the half, and across the three runs once, also at the half. Each band
    // lights as the lanes reach it. At this scale only the migrants of the half can be seen: there the lanes stop, a
    // few migrants travel from head to head across the groups of a run and one across the runs, and the lanes go on
    // once they have landed. [level, source lane, receiving lane]; level k groups hold 3^k agent tracks.
    const pick = (size) => { const g = Math.floor(r() * (81 / size)) * size, part = size / 3, a = Math.floor(r() * 3);
      const b = (a + 1 + Math.floor(r() * 2)) % 3; return [g + a * part + Math.floor(r() * part), g + b * part + Math.floor(r() * part)]; };
    const bands = [], migrants = [];
    POINTS.forEach((p, i) => {
      const { arrive, leave } = LAST.times[i];
      bands.push({ b: p.b, level: p.b === 0.5 ? 4 : p.l2 ? 2 : 1, t: arrive, end: leave });
      (p.b === 0.5 ? [3, 4] : []).forEach((level) => {
        for (let j = 0; j < (level === 4 ? 1 : 2); j++) {
          const [from, to] = pick(3 ** level), go = Math.min(level === 4 ? 0.42 : 0.3, leave - arrive - 0.03);
          migrants.push({ level, from, to, b: p.b, t: arrive + 0.015 * j, go });
        }
      });
    });
    return { levels, lanes, bands, migrants };
  })();

  // ---- drawing primitives. `ctx` is the context of the frame and `A` the opacity of the layer being drawn ------------
  let ctx, A;
  const alpha = (a) => { ctx.globalAlpha = clamp(a * A); };
  function path(c) { ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.bezierCurveTo(c[2], c[3], c[4], c[5], c[6], c[7]); }
  function stroke(c, color, width, a) { alpha(a); ctx.strokeStyle = color; ctx.lineWidth = width; path(c); ctx.stroke(); }
  function glow(c, color, a) { stroke(c, color, 5, P.glow * a); stroke(c, color, 1.5, a); }   // a line of light
  function line(x0, y0, x1, y1, color, width, a) { stroke([x0, y0, x0, y0, x1, y1, x1, y1], color, width, a); }
  function disc(x, y, r, color, a) { alpha(a); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); }
  function circle(x, y, r, color, width, a) { alpha(a); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.stroke(); }
  function square(x, y, s, color, a) { alpha(a); ctx.fillStyle = color; ctx.fillRect(x - s / 2, y - s / 2, s, s); }
  function rect(x, y, w, h, color, a) { alpha(a); ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
  function diamond(x, y, s, fill, edge, a) {
    alpha(a); ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 1.6; ctx.stroke();
  }
  function light(x, y, color, a, size) {   // a point of light: a core in a halo of its colour
    P.halo.forEach(([r, h]) => disc(x, y, r * size, color, h * a)); disc(x, y, P.core * size, CORE[color], a);
  }
  function bloom(x, y, color, age) {       // the brief bloom of a glyph that has just appeared
    const u = 1 - ease(age / 0.4);
    if (age >= 0 && u > 0) disc(x, y, (5 + 7 * (1 - u)) * glyph, color, P.bloom * u);
  }
  function text(s, x, y, font, color, a, align) {
    alpha(a); ctx.font = font; ctx.textAlign = align || 'left'; ctx.fillStyle = color; ctx.fillText(s, x, y);
    return ctx.measureText(s).width;
  }
  const sans = (s, x, y, size, color, a, align, weight) => text(s, x, y, (weight || 400) + ' ' + size + 'px ' + SANS, color, a, align);
  const mono = (s, x, y, size, color, a, align) => text(s, x, y, size + 'px ' + MONO, color, a, align);
  function inPanels(paint) {   // paints inside the width of the group panels, so the view can run past their right edge
    ctx.save(); ctx.beginPath(); ctx.rect(LAY.ring - 12, 0, X1 + 9 - (LAY.ring - 12), H); ctx.clip(); paint(); ctx.restore();
  }

  // ---- layers ----------------------------------------------------------------------------------------------------
  function frame() {   // the corners of the screen
    [[18, 18, 1, 1], [W - 18, 18, -1, 1], [18, H - 18, 1, -1], [W - 18, H - 18, -1, -1]].forEach(([x, y, sx, sy]) => {
      line(x, y, x + 14 * sx, y, RULE, 1, 1); line(x, y, x, y + 14 * sy, RULE, 1, 1);
    });
  }
  function panels() {   // the group panels, in the layout of the frame
    for (let g = 0; g < 3; g++) {
      const q = panel(g);
      alpha(1); ctx.fillStyle = PANEL; ctx.strokeStyle = EDGE; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(q.x + 10, q.y);
      ctx.arcTo(q.x + q.w, q.y, q.x + q.w, q.y + q.h, 10); ctx.arcTo(q.x + q.w, q.y + q.h, q.x, q.y + q.h, 10);
      ctx.arcTo(q.x, q.y + q.h, q.x, q.y, 10); ctx.arcTo(q.x, q.y, q.x + q.w, q.y, 10); ctx.fill(); ctx.stroke();
    }
  }
  function base() {   // the line and the name of the budget axis
    mono('shared budget', LAY.x0 - 14, Y_AXIS + 5, 16, MUTED, 1, 'right');
    line(LAY.x0, Y_AXIS, X1, Y_AXIS, RULE, 1, 1);
  }

  // The budget axis in the current view, `at` mapping a share of the budget to the screen: a tick at every tenth and
  // a longer one at every quarter.
  function axis(at, a) {
    for (let j = 0; j <= 20; j++) {
      const x = at(j / 20), quarter = j % 5 === 0;
      if (x > X1 + 0.5 || (j % 2 && !quarter)) continue;
      line(x, Y_AXIS, x, Y_AXIS + (quarter ? 9 : 5), RULE, 1, a);
      if (quarter && j % 20) mono(5 * j + '%', x, Y_AXIS + 26, 16, MUTED, a, 'center');
    }
  }
  // A migration band at x, lit by `lit`: one band across the groups at level 2, one per group panel at level 1. A
  // band is faint ahead of the run, lights up at its migration and stays faintly lit.
  function band(x, level2, lit) {
    const top = panel(0).y;
    if (level2) rect(x - 6.5, top, 13, panel(2).y + panel(2).h - top, P.band, P.bandGain * lit);
    else for (let g = 0; g < 3; g++) rect(x - 4.5, panel(g).y, 9, panel(g).h, P.band, P.bandGain * lit);
  }
  function schedule(t) {   // the migration bands of the run
    inPanels(() => POINTS.forEach((p, i) => {
      band(bx(p.b), p.l2, 0.03 + 0.02 * ramp(t, ARRIVE[i], 0.2) + 0.14 * span(t, ARRIVE[i], Math.max(LEAVE[i], ARRIVE[i] + 0.3), 0.15));
    }));
  }

  // The readout of the budget: [share spent, opacity of the readout, x of the front on the axis, opacity of its line].
  // In the coda the readout steps aside: there the agent tracks' rounds are the subject, and the deeper run spends a
  // larger budget. The line on the axis follows the agent tracks.
  function meter(t) {
    if (t < C0) { const b = budget(t); return [b, 1, bx(b), 1]; }
    if (t < C_SWEEP - 0.3) { const a = 1 - ramp(t, C0, 0.4); return [1, a, X1, a]; }
    if (t < C_SWEPT) { const b = WIDE.budget(t); return [b, 0, LAY.x0 + b * (X1 - LAY.x0), ramp(t, C_SWEEP - 0.3, 0.3)]; }
    return [1, 0, X1, 1 - ramp(t, E0, 0.4)];
  }

  function hud(t) {
    const second = ramp(t, ARRIVE[0], 0.4), wide = ramp(t, C0, 0.6), deep = ramp(t, C_SWEEP - 0.5, 0.6);
    mono('Directive divergence', 32, Y_HUD, 20, TEXT, 1 - second);
    // the stage titles of the coda: each fades out before the next fades in
    const out = (u) => clamp(1 - 2 * u), into = (u) => clamp(2 * u - 1);
    mono('Selective convergence', 32, Y_HUD, 20, TEXT, second * out(wide));
    mono('Scaling width', 32, Y_HUD, 20, TEXT, into(wide) * out(deep));
    mono('Scaling depth', 32, Y_HUD, 20, TEXT, into(deep) * (1 - ramp(t, E0, 0.4)));
    // The close takes the paper's thesis as its title (drawn in closing). It is wider than the slot beside the key, so
    // the key steps aside.
    const keep = 1 - ramp(t, E1 - 0.4, 0.3);
    // the glyphs, named as each first appears
    const keys = [[-0.4, 'orchestrator', (x, a) => square(x, Y_HUD - 5, 8, TEXT, a)], [2.7, 'worker', (x, a) => circle(x, Y_HUD - 5, 4.6, TEXT, 1.5, a)],
      [T_SEARCH + 0.4, 'candidate', (x, a) => disc(x, Y_HUD - 5, 3, TEXT, a)]];
    let x = 340;
    keys.forEach(([t0, name, mark]) => {
      const a = (0.85 * ramp(t, t0, 0.4) + 0.15 * span(t, t0, t0 + 1.4, 0.3)) * keep;
      mark(x, a); x += 13 + mono(name, x + 13, Y_HUD, 16, MUTED, a) + 28;
    });
    const [b, shown, head, run] = meter(t);
    mono('budget', W - 94, Y_HUD, 16, MUTED, shown, 'right');
    mono(Math.round(100 * b) + '%', W - 32, Y_HUD, 20, TEXT, shown, 'right');
    line(LAY.x0, Y_AXIS, head, Y_AXIS, TEXT, 1.5, 0.9 * run);
    if (head > LAY.x0) disc(head, Y_AXIS, 2.8, TEXT, run);
    // the two kinds of migration, named at the first of each
    [[0, 'Migration, level 1', 'within a group', LEAVE[0] + 0.4], [2, 'Migration, level 2', 'across groups', LEAVE[2] + 0.3]].forEach(([i, name, where, until]) => {
      const a = span(t, ARRIVE[i] + 0.1, until, 0.3), xb = bx(POINTS[i].b);
      if (!a) return;
      const left = xb > 900, dx = left ? -12 : 12, align = left ? 'right' : 'left';   // on the side of the band that has room
      mono(name, xb + dx, 95, 17, TEXT, a, align); mono(where, xb + dx, 115, 16, MUTED, a, align);
      line(xb, 80, xb, panel(0).y - 5, MUTED, 1, 0.8 * a);
    });
  }

  function leader(x0, x1, y, color, a) {   // a dotted line from an agent track's orchestrator to its worker
    if (x1 <= x0 || a <= 0) return;
    alpha(a); ctx.strokeStyle = color; ctx.lineWidth = 1.2; ctx.setLineDash([0.1, 4.2]);
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.setLineDash([]);
  }

  // A curve of the hierarchy grows from t0 for d seconds behind a point of light.
  function grow(c, t, t0, d) {
    const u = ease((t - t0) / d);
    if (u <= 0) return;
    const drawn = part(c, 0, u);
    glow(drawn, SLATE, 0.8);
    if (u < 1) light(drawn[6], drawn[7], SLATE, 1, 0.8);
  }

  // The hierarchy. At the end it steps back, except the path to the agent track that holds the best candidate.
  function hierarchy(t, S, dim) {
    const yTop = Y[4], kept = (k) => S * (k === WINNER ? 1 : dim);
    GROUPS.forEach((group, g) => {
      const y = Y[3 * g + 1], t0 = 0.25 + 0.08 * g, t1 = 1.25 + 0.08 * g;
      A = kept(g === Math.floor(WINNER / 3) ? WINNER : -1);
      grow(y === yTop ? [X_TOP, y, X_TOP, y, LAY.group, y, LAY.group, y] : [X_TOP, yTop, X_TOP, y, X_TOP + 32, y, LAY.group, y], t, t0, 0.7);
      // The group's direction, which steps aside in the coda with the agent tracks' names: there only the scaling shows.
      const shown = ramp(t, t0 + 0.55, 0.4) * (1 - ramp(t, C0, 0.35));
      group.direction.forEach((word, j) => sans(word, X_LABEL, y + (g === 2 ? 25 : -31) + 21 * j, 19, TEXT, 0.94 * shown));
      bloom(LAY.group, y, TEXT, t - t0 - 0.6);
      square(LAY.group, y, 8, TEXT, ramp(t, t0 + 0.55, 0.2));
      group.tracks.forEach((name, j) => {
        const k = 3 * g + j, tk = t1 + 0.04 * j, named = ramp(t, tk + 0.55, 0.35);
        // In the coda the agent track's name, worker and leader step aside, and its orchestrator moves to the middle
        // of the three agent tracks it will lead.
        const aside = 1 - ramp(t, C0, 0.35), yk = Y[k] + (Y27[3 * k + 1] - Y[k]) * ramp(t, C_GROW - 0.3, 0.5);
        A = kept(k);
        grow(flow(LAY.group, y, LAY.track, yk), t, tk, 0.6);
        const end = X_TRACK + 22 + sans(name, X_TRACK + 14 - 6 * (1 - named), Y[k] + 6.5, 19, LABELS[k], named * aside);
        const led = ramp(t, 2.45 + 0.03 * k, 0.35);   // a dotted leader to the worker
        leader(end, end + (X_RING - 10 - end) * led, Y[k], COLORS[k], 0.55 * led * aside);
        bloom(X_RING, Y[k], COLORS[k], t - 2.7 - 0.03 * k);
        circle(X_RING, Y[k], 5, COLORS[k], 1.7, ramp(t, 2.7 + 0.03 * k, 0.3) * aside);
        bloom(LAY.track, yk, TEXT, t - tk - 0.5);
        square(LAY.track, yk, 6, TEXT, ramp(t, tk + 0.45, 0.2));
        if (t < C_GROW) return;
        A = S;   // the new level: three agent tracks, each with its orchestrator, its worker and a leader between them
        for (let i = 0; i < 3; i++) {
          const n = 3 * k + i, tn = C_GROW + 0.12 * g + 0.05 * j + 0.02 * i, yn = Y27[n];
          grow(flow(LAY.track, yk, LAY.leaf, yn), t, tn, 0.5);
          bloom(LAY.leaf, yn, TEXT, t - tn - 0.45);
          square(LAY.leaf, yn, 4.5, TEXT, ramp(t, tn + 0.4, 0.2));
          const lead = ramp(t, tn + 0.45, 0.35);
          leader(LAY.leaf + 7, LAY.leaf + 7 + (LAY.ring - 13 - LAY.leaf) * lead, yn, COLORS[k], 0.45 * lead);
          circle(LAY.ring, yn, 3, COLORS[k], 1.3, ramp(t, tn + 0.75, 0.3));
        }
      });
    });
    A = S;
    square(X_TOP, yTop, 11, TEXT, 1);   // the top orchestrator is there from the first frame
  }

  function tracks(t, S, dim) {
    const out = ramp(t, T_SEARCH - 0.35, 0.35);   // the tracks leave their workers just before the search starts
    if (!out) return;
    const kept = (k) => S * (k === WINNER ? 1 : dim);
    RUN.tracks.forEach((track, k) => {
      A = kept(k);
      const hx = t < T_SEARCH ? X_RING + 5 + (bx(EDGES[0]) - X_RING - 5) * out : bx(front(k, t));
      let now = k;
      track.pieces.forEach((piece, j) => {
        const next = track.pieces[j + 1], x = j ? bx(piece.b) : X_RING + 5, end = Math.min(hx, next ? bx(next.b) : hx);
        if (end > x) { line(x, track.y, end, track.y, COLORS[piece.color], 5, 0.12); line(x, track.y, end, track.y, COLORS[piece.color], 1.5, 0.95); }
        if (x <= hx && piece.t <= t) now = piece.color;
      });
      track.candidates.forEach((c) => {
        if (c.t > t) return;
        const x = bx(c.b), top = t < c.until, color = COLORS[c.color];
        bloom(x, c.y, color, t - c.t);
        if (top) disc(x, c.y, P.top[0] * glyph, color, P.top[1]);
        disc(x, c.y, (top ? 3.1 : 2.5) * glyph, color, 1);
        if (top) disc(x, c.y, P.top[2] * glyph, CORE[color], P.top[3]);
        if (c.ring !== undefined) circle(x, c.y, 5 * glyph, COLORS[c.ring], 1.3, 0.95 - 0.35 * ramp(t, c.t + 0.6, 0.8));
      });
      const lit = 1 - ramp(t, T_SPENT, 0.3);   // the front of the track: a point of light with a short tail
      const tail = CORE[COLORS[now]];
      for (let j = 0; j < 3 && lit; j++) line(Math.max(X_RING + 5, hx - 14 * (j + 1)), track.y, hx, track.y, tail, P.tail[0], P.tail[1] * lit);
      if (lit) light(hx, track.y, COLORS[now], lit, 0.85);
    });
    RUN.diamonds.forEach((d) => {
      if (t < d.t) return;
      A = kept(d.k);
      bloom(bx(d.b), Y[d.k], COLORS[d.edge], t - d.t);
      diamond(bx(d.b), Y[d.k], (5.2 + 3 * (1 - ease((t - d.t) / 0.35))) * glyph, COLORS[d.fill], COLORS[d.edge], 1);
    });
  }

  function migrants(t, S, dim) {
    RUN.migrants.forEach((m) => {
      if (t < m.launch) return;
      A = S * (m.to === WINNER ? 1 : dim);
      const curve = flow(bx(m.b0), m.y0, bx(m.b1) + m.end[0], m.y1 + m.end[1]);
      const color = COLORS[m.color], since = t - m.decide, admitted = m.decision !== 'ignore';
      // It travels to the receiving track and waits there for the decision. Admitted, it enters the track.
      const u = since < 0 ? m.wait * ease((t - m.launch) / m.travel) : admitted ? m.wait + (1 - m.wait) * ease(since / ENTER) : 1;
      const flying = t < m.launch + m.travel || (admitted && t < m.land);
      // Its trace. Adopted, it stays as a fainter line of the track, whose colour now continues the migrant's.
      // Combined, it fades once the search goes on: the diamond keeps the record. Ignored, it stays as an open circle
      // until the search goes on.
      const gone = m.slow ? ramp(t, LEAVE[m.point] + 0.2, 0.5) : ease(since / 0.3);
      const trace = since < 0 ? 0.5
        : m.decision === 'adopt' ? 0.8 - 0.3 * ramp(t, m.land + 0.4, 0.8)
        : m.decision === 'combine' ? (0.24 + 0.26 * (1 - ease(since / 0.6))) * (1 - gone)
        : (0.5 - 0.15 * ease(since / 0.4)) * (1 - gone);
      const head = u < 1 ? part(curve, 0, Math.max(u, 0.001)) : curve;
      if (trace > 0.01) stroke(head, color, m.decision === 'adopt' && since >= 0 ? 1.5 : 1.2, trace);
      if (flying) {   // a point of light with a short trail
        for (let j = 0; j < 4; j++) {
          const a = Math.max(0, u - 0.1 * (j + 1)), b = Math.max(0, u - 0.1 * j);
          if (b > a) stroke(part(curve, a, b), color, 2.8 - 0.4 * j, (0.7 - 0.16 * j) * P.trail);
        }
        light(head[6], head[7], color, 1, m.slow ? 1 : 0.85);
      } else if (since < 0) {
        light(head[6], head[7], color, 1, 0.9);
      } else if (!admitted && m.slow) {
        circle(curve[6], curve[7], 4, color, 1.4, (1 - 0.2 * ease(since / 0.4)) * (1 - gone));
        bloom(curve[6], curve[7], color, since);
      } else if (admitted) {
        bloom(curve[6], curve[7], color, t - m.land);
      }
    });
  }

  function tags(t) {   // the three decisions, each tagged once at the first migration, next to the event it names
    [['ignore', T_IGNORE], ['combine', T_COMBINE], ['adopt', T_ADOPT]].forEach(([word, t0], j) => {
      const m = RUN.tags[j], a = span(t, t0, LEAVE[0] + 0.15, 0.3);
      if (!a) return;
      const x = bx(m.b1) + 26, y = m.y1;
      square(x + 3.5, y - 0.5, 7, TEXT, a); mono(word, x + 14, y + 6, 18, TEXT, a);
    });
  }

  function best(t) {   // the end of the run: its best candidate lights up inside a reticle
    const c = RUN.best, on = ramp(t, T_END, 0.5);
    if (!on) return;
    const x = bx(c.b), y = c.y, color = COLORS[c.color], wave = clamp((t - T_END) / 1.2);
    circle(x, y, 8 + 52 * ease(wave), color, 1.5, 0.75 * (1 - wave));
    P.best.forEach(([radius, a]) => disc(x, y, radius, color, a * on));   // a soft halo
    disc(x, y, 5, color, on); disc(x, y, P.bestCore, CORE[color], on);
    const r = 24 - 8 * (1 - on), arm = 9;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {   // four corners
      line(x + r * sx, y + r * sy, x + (r - arm) * sx, y + r * sy, TEXT, 2, on);
      line(x + r * sx, y + r * sy, x + r * sx, y + (r - arm) * sy, TEXT, 2, on);
    });
    // its name, under its group panel, on a leader from the reticle
    const q = panel(Math.floor(WINNER / 3)), yl = q.y + q.h + 14, a = ramp(t, T_END + 0.3, 0.4);
    line(x, y + r + 4, x, yl, TEXT, 1.3, a); line(x, yl, x - 12, yl, TEXT, 1.3, a);
    sans('best candidate', x - 20, yl + 7, 20, TEXT, a, 'right', 500);
  }

  // The coda in the panels: the bands of the wider and the deeper run, and the 27 agent tracks with their fine
  // candidates and combinations. The view holds the wider run, then pulls back as the agent tracks run deeper.
  function coda(t, S) {
    const shown = ramp(t, C_SWEEP - 0.7, 0.4);
    if (!shown) return;
    const z = view(t), at = (b) => LAY.x0 + b * z * (X1 - LAY.x0);
    const g = 0.75 + 0.25 * clamp((z - 1 / DEPTH) / (1 - 1 / DEPTH)), deep = ramp(t, C_DEEP, 0.7);
    CODA.bands.forEach((m) => {
      A = S * shown * (m.deep ? deep : 1 - deep);
      if (A > 0) band(at(m.b), m.l2, 0.03 + 0.02 * ramp(t, m.t, 0.2) + 0.14 * span(t, m.t, Math.max(m.end, m.t + 0.12) + 0.1, 0.1));
    });
    const lit = 1 - ramp(t, C_DEEPER, 0.3);
    CODA.lanes.forEach((lane, n) => {
      A = S * shown;
      const color = COLORS[lane.color], y = lane.y;
      const hx = t < C_SWEEP ? LAY.ring + 3 + (LAY.x0 - LAY.ring - 3) * ramp(t, C_SWEEP - 0.35, 0.35) : at(CODA.front(n, t));
      // The line recedes behind its candidates, which are fine points: in depth they are what shows the rounds.
      line(LAY.ring + 3, y, hx, y, color, 4, P.glow); line(LAY.ring + 3, y, hx, y, color, 1.1, 0.5);
      lane.candidates.forEach((c) => {
        if (c.t > t) return;
        disc(at(c.b), y, 1.7 * g, color, 1);
      });
      // The combinations of the wider run fade as the deeper run begins, as its bands do, so the candidates keep one
      // density along the whole agent track.
      lane.diamonds.forEach((d) => {
        const a = d.deep ? 1 : 1 - deep;
        if (d.t <= t && a > 0) diamond(at(d.b), y, 2.4 * g, color, COLORS[d.edge], a);
      });
      if (lit) light(hx, y, color, lit, 0.5);
    });
  }

  // The close. The run of the coda, frozen at C_FIX, eases down into one point of light at the place of its node: the
  // view pulls back and drifts there. A new top orchestrator leads that point and two siblings, the dotted stub of
  // Figure 4 beside it. Then each of the three branches out, level by level, to its 27 agent tracks, their lanes
  // stretch to the right edge as faint lines of light, and the field dissolves, the points of light last.
  function close(t, S) {
    const u = ease((t - E0) / (E1 - E0)), gone = 1 - ramp(t, E4, 0.4), nodes = CLOSE.levels[0];
    const yr = Y[4], mid = nodes[1], cx = mix(606, mid.x, u), cy = mix(340, mid.y, u);
    if (u < 1) {
      const s = Math.exp(Math.log(1 / 30) * u), a = S * (1 - ramp(t, E1 - 0.4, 0.3));
      ctx.save(); ctx.transform(s, 0, 0, s, cx - 606 * s, cy - 340 * s);
      LAY = layout(C_FIX); A = a; panels(); hierarchy(C_FIX, a, 1); inPanels(() => coda(C_FIX, a));
      ctx.restore();
    }
    A = S * gone;   // the run, as one point at the centre it eases down to
    light(cx, cy, SLATE, ramp(t, E1 - 0.6, 0.4) * (1 - ramp(t, E2 + 0.05, 0.25)), 1.1);
    if (t < E1 - 0.2) return;
    // the new top orchestrator, the stub of Figure 4 beside it, and its three children
    bloom(XR, yr, TEXT, t - E1 + 0.1);
    square(XR, yr, 11, TEXT, ramp(t, E1 - 0.1, 0.2));
    const stub = ramp(t, E1 + 0.3, 0.4);
    leader(XR - 46, XR - 10, yr, MUTED, 0.9 * stub);
    alpha(stub); ctx.strokeStyle = MUTED; ctx.lineWidth = 1.1; ctx.strokeRect(XR - 58.5, yr - 4.5, 9, 9);
    text('up to', XR - 59, yr - 17, 'italic 400 15px ' + SANS, MUTED, stub);
    text('level L', XR - 59, yr + 28, 'italic 400 15px ' + SANS, MUTED, stub);
    nodes.forEach((n, g) => {
      grow(g === 1 ? [XR, yr, XR, yr, n.x, n.y, n.x, n.y] : [XR, yr, XR, n.y, XR + 32, n.y, n.x, n.y], t, E1, 0.6);
      if (g !== 1) light(n.x, n.y, SLATE, ramp(t, E1 + 0.5, 0.15) * (1 - ramp(t, E2 + 0.05, 0.25)), 1.1);   // the siblings
    });
    // The larger hierarchy branches out, a level at a time, its curves finer at each level down so the 81 do not merge.
    const twig = (c, t0, width, a, tip) => {
      const v = ease((t - t0) / 0.32);
      if (v <= 0) return;
      const drawn = part(c, 0, v);
      if (width > 1.2) glow(drawn, SLATE, 0.8); else stroke(drawn, SLATE, width, a);
      if (v < 1) light(drawn[6], drawn[7], SLATE, 1, tip);
    };
    CLOSE.levels.forEach((level, j) => {
      level.forEach((n, i) => {
        const t0 = E2 + 0.3 * j + 0.25 * i / level.length, p = j ? CLOSE.levels[j - 1][n.parent] : nodes[i];
        if (j) twig(flow(p.x, p.y, n.x, n.y), t0 - 0.3, [0, 1.5, 1.1, 0.8][j], [0, 0.8, 0.75, 0.6][j], [0, 0.8, 0.6, 0.45][j]);
        square(n.x, n.y, n.size, TEXT, (j === 3 ? 0.7 : 1) * ramp(t, t0, 0.15));
      });
    });
    // the lanes stretch to the right edge with their migrations, and the field dissolves
    const leaf = CLOSE.levels[3][0].x + 6, lit = 1 - ramp(t, E4 + 0.15, 0.35), xb = (b) => leaf + (X1 - leaf) * b;
    const top = Y81[0] - 7, depth = Y81[80] + 7 - top;
    CLOSE.bands.forEach((m) => {   // faint ahead of the agent tracks, lit while they hold there
      const w = [0, 3, 5, 8, 8][m.level], shown = ramp(t, E3 - 0.2, 0.3);
      A = S * gone * shown;
      rect(xb(m.b) - w / 2, top, w, depth, P.band, P.bandGain * (0.025 + 0.02 * ramp(t, m.t, 0.2) + 0.12 * span(t, m.t, Math.max(m.end, m.t + 0.12) + 0.1, 0.1)));
    });
    CLOSE.lanes.forEach((lane) => {
      const hx = leaf + (X1 - leaf) * LAST.front(t, lane.lag), color = COLORS[lane.color];
      if (hx <= leaf + 0.5) return;
      A = S * gone; line(leaf, lane.y, hx, lane.y, color, 3, P.glow); line(leaf, lane.y, hx, lane.y, color, 1, 0.5);
      A = S; if (lit > 0) light(hx, lane.y, color, lit, 0.4);
    });
    // Migrants: while the lanes hold at a migration, a point of light travels from the head of its lane to the head of
    // the receiving lane, on a curve that bows ahead of the heads, longer at each level up. Then a faint trace fades.
    // No decisions are drawn at this scale.
    CLOSE.migrants.forEach((m) => {
      const go = m.go, since = t - m.t;
      if (since < 0 || since > go + 0.3) return;
      const x = xb(m.b), src = CLOSE.lanes[m.from], dst = CLOSE.lanes[m.to], k = clamp((Math.abs(dst.y - src.y) * 0.4 - 8) / 52) * 52 + 8;
      const curve = [x, src.y, x + k, src.y, x + k, dst.y, x, dst.y], u = ease(since / go), color = COLORS[src.color];
      A = S * gone;
      if (u < 1) {
        stroke(part(curve, 0, Math.max(u, 0.001)), color, 1, 0.3);
        for (let j = 0; j < 3; j++) {
          const a = Math.max(0, u - 0.08 * (j + 1)), b = Math.max(0, u - 0.08 * j);
          if (b > a) stroke(part(curve, a, b), color, 2 - 0.4 * j, (0.45 - 0.12 * j) * P.trail);
        }
        const head = part(curve, 0, Math.max(u, 0.001));
        light(head[6], head[7], color, 0.8, m.level === 4 ? 0.8 : 0.6);
      } else stroke(curve, color, 1, 0.3 * (1 - ease((since - go) / 0.3)));
    });
    closing(t);
  }

  // ---- the title card ----------------------------------------------------------------------------------------------
  // The name between two staves, in the run's own glyphs and type: on each side four agent tracks in two groups, their
  // candidates, two migrations and one migrant, rising on the left and falling on the right, combined where it lands.
  // Under the name, the paper's title in two lines, in the serif italic and the deep teal of the project page's hero.
  // At 28 px its lines run as wide as the name. CARD_Y centres the staves, the name and the title on the frame.
  const NAME = 'Polyphonic Agents', NAME_SIZE = 56, TITLE_SIZE = 28;
  const CARD_Y = Math.round(322 - 1.135 * TITLE_SIZE), CARD_BASE = CARD_Y + 20;
  const TITLE = ['Scaling Multi-Agent Automated Discovery with', 'Directive Divergence and Selective Convergence'];
  const titleLines = (lift, a) => TITLE.forEach((line, j) => (   // 22 px under the name's descenders, 1.3 apart
    text(line, W / 2, CARD_BASE + 37 + 0.72 * TITLE_SIZE + 1.3 * TITLE_SIZE * j - lift, 'italic 400 ' + TITLE_SIZE + 'px ' + SERIF, P.title, a, 'center')));
  const RAILS = [-27, -13, 13, 27], RAIL_COLORS = [0, 1, 3, 4], AT_REST = RAILS.map((d) => CARD_Y + d);
  function card() {   // where the name and the two staves stand
    ctx.font = NAME_SIZE + 'px ' + MONO;
    const w = ctx.measureText(NAME).width, x0 = W / 2 - w / 2;
    return { x0, left: [64, x0 - 34], right: [x0 + w + 34, W - 64] };
  }
  const cardName = (x, y, size, a) => text(NAME, x, y, size + 'px ' + MONO, TEXT, a);
  // One stave from xa to xb. drawn: the share of each agent track drawn from its start, with its candidates. flown: how
  // far the migrant has travelled (1: landed and combined). a: opacity of the stave, ma: of its migrant. ys: the
  // heights of the four agent tracks.
  function stave([xa, xb], up, drawn, flown, a, ma, ys) {
    const len = xb - xa, at = (f) => xa + f * len;
    A = a;
    [0.36, 0.7].forEach((f) => rect(at(f) - 3.5, CARD_Y - 37, 7, 74, P.band, P.bandGain * (drawn >= f ? 0.1 : 0.03) * clamp(3 * drawn)));
    ys.forEach((y, j) => {
      const color = COLORS[RAIL_COLORS[j]];
      if (drawn > 0.01) glow([xa, y, xa, y, at(drawn), y, at(drawn), y], color, 1);
      [0.1, 0.52, 0.9].forEach((f, i) => {
        if (f > drawn) return;
        if (i === 2) disc(at(f), y, P.top[0], color, P.top[1]);
        disc(at(f), y, i === 2 ? 3.1 : 2.5, color, 1);
        if (i === 2) disc(at(f), y, P.top[2], CORE[color], P.top[3]);
      });
    });
    const [from, to, f0, f1] = up ? [2, 1, 0.1, 0.36] : [1, 2, 0.52, 0.7];
    if (flown <= 0 || ma <= 0) return;
    const curve = flow(at(f0), ys[from], at(f1), ys[to]), color = COLORS[RAIL_COLORS[from]];
    A = a * ma;
    if (flown < 1) {   // a point of light with a short trail
      for (let j = 0; j < 3; j++) {
        const u0 = Math.max(0, flown - 0.12 * (j + 1)), u1 = Math.max(0, flown - 0.12 * j);
        if (u1 > u0) stroke(part(curve, u0, u1), color, 2.4 - 0.4 * j, (0.7 - 0.18 * j) * P.trail);
      }
      const head = part(curve, 0, Math.max(flown, 0.001));
      light(head[6], head[7], color, 1, 0.9);
    } else {
      stroke(curve, color, 1.2, 0.4);
      diamond(at(f1), ys[to], 5.2, COLORS[RAIL_COLORS[to]], color, 1);
    }
  }
  function titleCard() {
    const g = card();
    A = 1; cardName(g.x0, CARD_BASE, NAME_SIZE, 1); titleLines(0, 1);
    stave(g.left, true, 1, 1, 1, 1, AT_REST); stave(g.right, false, 1, 1, 1, 1, AT_REST);
  }
  // The opening: the card holds, then the name lifts away, the staves draw back to their starts, and the starts of the
  // left stave meet in one point, which becomes the top orchestrator of the first frame of the run.
  function opening(t) {
    if (t < CARD) { titleCard(); return; }
    // The point arrives at the top orchestrator's place before the run's first frame fades in around it.
    const f = ramp(t, CARD + 0.8, 0.4), g = card(), back = 1 - ramp(t, CARD, 0.5), meet = ramp(t, CARD + 0.25, 0.3);
    const move = ramp(t, CARD + 0.45, 0.35);
    if (f > 0) scene(0, f);
    A = 1; cardName(g.x0, CARD_BASE - 22 * ramp(t, CARD, 0.45), NAME_SIZE, 1 - ramp(t, CARD, 0.45));
    titleLines(22 * ramp(t, CARD, 0.45), 1 - ramp(t, CARD, 0.35));   // the paper's title leaves just ahead of the name
    stave(g.left, true, back, 1, 1, 1 - ramp(t, CARD, 0.3), RAILS.map((d) => CARD_Y + d * (1 - meet)));
    stave(g.right, false, back, 1, 1 - ramp(t, CARD, 0.5), 1 - ramp(t, CARD, 0.3), AT_REST);
    A = 1;
    square(mix(g.left[0], X_TOP, move), mix(CARD_Y, Y[4], move), mix(4, 11, move), TEXT, ramp(t, CARD + 0.25, 0.2));   // under the run's own
  }
  // The end of the close: "with Polyphonic Agents" joins its title. As the field dissolves, the rest of the title
  // leaves and the name moves and grows to the card, and the two staves draw in, so the loop ends on its first frame.
  function closing(t) {
    if (t < E1) return;
    const shown = ramp(t, E1, 0.4), join = ramp(t, JOIN, 0.6), leave = 1 - ramp(t, E4, 0.4), g = card();
    A = 1;
    const w1 = mono('Scaling multi-agent automated discovery', 32, Y_HUD, 20, TEXT, shown * leave);
    const slide = 10 * (1 - join), w2 = mono(' with ', 32 + w1 + slide, Y_HUD, 20, TEXT, join * leave);
    const grow = ramp(t, E4 + 0.3, 0.9), x = 32 + w1 + w2 + slide;
    if (grow >= 1) cardName(g.x0, CARD_BASE, NAME_SIZE, 1);
    else cardName(mix(x, g.x0, grow), mix(Y_HUD, CARD_BASE, grow), mix(20, NAME_SIZE, grow), join);
    const drawn = ramp(t, E4 + 1, 0.6), flown = ramp(t, E4 + 1.35, 0.35), title = ramp(t, E4 + 1.2, 0.4);
    if (title > 0) { A = 1; titleLines(0, title); }   // the paper's title, once the name has settled
    if (drawn > 0) { stave(g.left, true, drawn, flown, 1, 1, AT_REST); stave(g.right, false, drawn, flown, 1, 1, AT_REST); }
  }

  // The caption line: a sentence per stage. During the migrations it is the key of the three decisions.
  const CAPTIONS = [
    [-1, T_SEARCH, 'Each orchestrator gives its agent tracks different directions.'],
    [T_SEARCH, ARRIVE[0], 'Each agent track searches in isolation along its assigned direction.'],
    [ARRIVE[0], T_IGNORE, 'An agent track receives the best candidates of other agent tracks only at migrations.'],
    [T_SPENT + 0.1, C0 + 0.35, 'The run returns the best candidate across all agent tracks.'],
    [C0 + 0.35, C_SWEEP - 0.2, ['With ', ['i', 'L'], ' levels of upper orchestrators and ', ['i', 'K'], ' children each, a run has ',
      ['i', 'W'], ' = ', ['i', 'K'], ['sup', 'L'], ' agent tracks.']],
    [C_SWEEP - 0.2, E0 + 0.3, ['Polyphonic Agents can also run more rounds per agent track, the depth ', ['i', 'D'], '.']],
  ];
  const DECISIONS = [['ignore', 'keeps its own candidate', T_IGNORE], ['combine', 'builds on both for a round', T_COMBINE],
    ['adopt', 'continues from the migrant', T_ADOPT]];

  // A centred line with italic variables and a superscript: each piece is a string, ['i', s] or ['sup', s].
  function rich(pieces, y, size, a) {
    const font = (piece) => (piece[0] === 'i' ? 'italic 400 ' + size : '400 ' + (piece[0] === 'sup' ? Math.round(0.68 * size) : size)) + 'px ' + SANS;
    const parts = pieces.map((piece) => (typeof piece === 'string' ? ['', piece] : piece));
    const widths = parts.map((piece) => text(piece[1], 0, 0, font(piece), TEXT, 0));
    let x = (W - widths.reduce((sum, w) => sum + w, 0)) / 2;
    parts.forEach((piece, j) => { text(piece[1], x, y - (piece[0] === 'sup' ? 0.42 * size : 0), font(piece), TEXT, a); x += widths[j]; });
  }

  function caption(t) {
    CAPTIONS.forEach(([t0, t1, line]) => {
      const a = span(t, t0, t1, 0.25);
      if (a && typeof line === 'string') sans(line, W / 2, Y_CAPTION, 24, TEXT, a, 'center');
      else if (a) rich(line, Y_CAPTION, 24, a);
    });
    const shown = 1 - ramp(t, T_SPENT - 0.15, 0.25);
    if (t < T_IGNORE || !shown) return;
    const widths = DECISIONS.map(([word, gloss]) => [sans(word, 0, 0, 21, TEXT, 0, 'left', 500), sans(gloss, 0, 0, 20, TEXT, 0)]);
    let x = (W - widths.reduce((sum, w) => sum + 50 + w[0] + 9 + w[1], 2 * 40)) / 2;
    DECISIONS.forEach(([word, gloss, t0], j) => {
      const a = ramp(t, t0, 0.3) * shown, y = Y_CAPTION, own = COLORS[1], other = COLORS[4];
      if (a && j === 0) {          // the migrant stops short of the track
        line(x, y - 3, x + 40, y - 3, own, 1.5, a); disc(x + 6, y - 3, 2.6, own, a); disc(x + 34, y - 3, 2.6, own, a);
        stroke(flow(x + 2, y - 18, x + 18, y - 13), other, 1.3, a); circle(x + 21.5, y - 13, 3.2, other, 1.3, a);
      } else if (a && j === 1) {   // a diamond, then a ringed candidate
        line(x, y - 6, x + 40, y - 6, own, 1.5, a); disc(x + 4, y - 6, 2.6, own, a);
        diamond(x + 18, y - 6, 4.8, own, other, a); disc(x + 34, y - 6, 2.4, own, a); circle(x + 34, y - 6, 4.7, other, 1.3, a);
      } else if (a) {              // the track continues from the migrant
        line(x, y - 2, x + 14, y - 2, own, 1.5, a); disc(x + 5, y - 2, 2.6, own, a);
        stroke(flow(x, y - 15, x + 20, y - 2), other, 1.5, a); line(x + 20, y - 2, x + 40, y - 2, other, 1.5, a); disc(x + 32, y - 2, 2.6, other, a);
      }
      sans(word, x + 50, y, 21, TEXT, a, 'left', 500); sans(gloss, x + 50 + widths[j][0] + 9, y, 20, MUTED, a);
      x += 50 + widths[j][0] + 9 + widths[j][1] + 40;
    });
  }

  // Everything at time t, at opacity S. At the end the run steps back behind its best candidate. In the coda the
  // finished run leaves the panels, the hierarchy steps forward again and folds, and the coda takes the panels. Each
  // scene draws its own panels and axis, so the title card can fade in the first frame of the run around itself.
  function scene(t, S) {
    const tm = Math.min(t, C0), out = 1 - ramp(t, C0, 0.35), deep = ramp(t, C_DEEP, 0.7);
    const b = Math.max(budget(tm), 0.01), dim = 1 - 0.62 * ramp(tm, T_END - 0.1, 0.6);
    zoom = reached(b) / b; glyph = 0.72 + 0.28 * clamp((zoom - 1) / 2.2);
    LAY = layout(t);
    const end = 1 - ramp(t, E0, 0.4);   // the axis steps aside for the close
    A = S; if (t < E0) panels();
    A = S * end; base();
    const span = X1 - LAY.x0;
    if (t < C0) axis(bx, 1);
    else if (t < C_DEEP) axis((s) => LAY.x0 + s * span, 1);   // the whole budget in view, as at the end of the run
    else {   // the axis of the wider run hands over to the axis of the deeper run, one after the other
      const z = view(t);
      axis((s) => LAY.x0 + s * z * span, clamp(1 - 2 * deep)); axis((s) => LAY.x0 + DEPTH * s * z * span, clamp(2 * deep - 1));
    }
    A = S * out; schedule(tm);
    A = S; hud(t);
    if (t < E0) {
      hierarchy(t, S, 0.4 + 0.6 * dim + 0.6 * (1 - dim) * (1 - out));
      inPanels(() => { if (out) { tracks(tm, S * out, dim); migrants(tm, S * out, dim); } coda(t, S); });
    } else close(t, S);
    A = S * out; if (out) { tags(tm); best(tm); }
    A = S; caption(t);
  }

  function draw(context, t, scale, theme) {
    ctx = context; t = ((t % DURATION) + DURATION) % DURATION; use(theme);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.globalAlpha = 1; ctx.fillStyle = GROUND_NOW; ctx.fillRect(0, 0, W, H);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.textBaseline = 'alphabetic';
    A = 1; frame();
    if (t < OPEN) opening(t); else scene(t - OPEN, 1);   // the title card, then the run, which ends on the card
    ctx.globalAlpha = 1;
  }

  // ---- playing ---------------------------------------------------------------------------------------------------
  // The theme of the page at an element: the nearest data-theme attribute that names one, else the element's CSS
  // color-scheme when it names one, else the system's preference.
  function theme(element) {
    const marked = element.closest && element.closest('[data-theme]'), named = marked && marked.getAttribute('data-theme');
    if (named === 'light' || named === 'dark') return named;
    const scheme = (root.getComputedStyle(element).colorScheme || '').split(/\s+/);
    if (scheme.includes('dark') !== scheme.includes('light')) return scheme.includes('dark') ? 'dark' : 'light';
    return root.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function mount(canvas) {
    const context = canvas.getContext('2d'), calm = root.matchMedia('(prefers-reduced-motion: reduce)');
    let at = 0, last = 0, request = 0, seen = false, held = false, mode = theme(canvas);
    const paint = () => draw(context, calm.matches ? STILL : at, canvas.width / W, mode);
    function size() {
      const width = canvas.clientWidth, ratio = Math.min(root.devicePixelRatio || 1, 3);
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(width * ratio * H / W);
      paint();
    }
    function step(now) {
      at = (at + Math.min(0.1, (now - last) / 1000)) % DURATION; last = now;
      paint(); request = root.requestAnimationFrame(step);
    }
    function update() {   // plays while it is in view, the page is visible and nobody has paused it
      const run = seen && !held && !calm.matches && !document.hidden;
      if (run && !request) { last = root.performance.now(); request = root.requestAnimationFrame(step); }
      if (!run && request) { root.cancelAnimationFrame(request); request = 0; }
      if (!run) paint();
    }
    function retheme() {  // the page changed its theme: repaint at once, playing or not
      const now = theme(canvas);
      if (now !== mode) { mode = now; paint(); }
    }
    new root.ResizeObserver(size).observe(canvas);
    new root.IntersectionObserver((entries) => { seen = entries[0].isIntersecting; update(); }, { threshold: 0.2 }).observe(canvas);
    document.addEventListener('visibilitychange', update);
    calm.addEventListener('change', update);
    root.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);
    const watch = { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] };
    const observer = new root.MutationObserver(retheme);
    observer.observe(document.documentElement, watch);
    if (document.body) observer.observe(document.body, watch);
    if (document.fonts) document.fonts.ready.then(paint);
    size();
    return { toggle() { held = !held; update(); return !held; } };
  }

  root.PolyphonicRun = { W, H, DURATION, STILL, GROUND, draw, mount, theme };
})(this);
