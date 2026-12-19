(() => {
  const trialHeights = [
    78.08, 81.18, 80.87, 79.19, 73.82, 74.36, 74.46, 73.26, 74.87, 72.57, 71.92,
    68.48, 69.84, 68.57, 69.14, 63.48, 64.33, 62.87, 62.76, 64.0, 64.44, 65.94,
    57.47, 58.12, 61.04, 58.45, 57.64, 59.34, 60.04, 56.64, 50.85, 49.3, 50.49,
    49.65, 50.43, 49.45, 50.02, 51.19, 49.23, 40.9, 39.81, 39.58, 41.57, 42.01,
    40.55, 40.96, 43.06, 39.3, 21.35, 22.09, 24.36, 22.38, 21.7, 20.91, 22.85,
    24.18, 18.73, 18.69, 22.78, 17.79, 17.45, 19.32, 18.12, 16.64, 17.78, 19.65,
    16.14, 14.41, 15.77, 15.87, 17.85, 16.16, 14.66, 16.26, 18.46, 20.33, 16.83,
    14.41, 12.94, 11.64, 14.84, 15.72, 15.74, 13.3, 15.88, 16.92, 12.37, 15.91,
    12.17, 16.63, 18.41, 17.55, 13.33, 11.24, 14.32, 10.25, 11.39, 9.82, 8.83,
    9.49, 11.35, 10.13, 6.54, 5.79, 6.24, 9.97, 7.17, 9.69, 6.13, 10.51, 8.19,
    5.37, 10.91, 3.73, 5.13, 8.59, 8.16, 12.53, 4.11, 3.36, 3.14, 4.15, 1.75,
    2.09, 1.41, 5.28, 0.68, 4.53, 2.39, 1.99, 9.76, 6.81, 4.0, 3.12, 3.07, 2.91,
    6.26, 4.07, 4.95, 1.06, 3.58, 3.72, 2.68, 5.43, 2.93, 0.98, 1.66, 2.04,
    8.84, 0.89, 1.55, 5.24, 3.06, 3.35, 3.69, 9.21, 3.83, 8.44, 9.72, 4.09,
    2.24, 2.55, 2.99, 2.91, 1.45, 1.33, 7.03, 1.29, 3.79, 1.13, 2.59, 3.24, 4.1,
    1.91, 1.94, 0.98, 2.51, 1.29, 2.71, 2.25, 0.65, 3.08, 6.28, 4.39, 3.86,
    3.73, 1.43, 3.0, 1.83, 3.05, 5.17, 4.21, 6.21, 0.77, 5.59, 0.62, 7.26, 8.26,
    7.12, 2.64, 2.92, 6.81, 1.87, 4.86, 2.59, 1.7, 4.66, 1.28, 2.03, 1.13, 3.3,
    4.62, 3.98, 2.75, 5.26, 2.15, 7.85, 4.71, 2.8, 3.58, 2.53, 1.12, 0.97,
    10.53, 1.41, 5.0, 3.58, 6.91, 7.09, 4.63, 4.13, 7.73, 0.69, 5.27, 1.72,
    8.79, 1.23, 2.5, 2.42, 1.88, 3.04, 4.29, 6.92, 1.53, 1.49, 2.1, 4.82, 7.99,
    2.37, 3.58, 4.62, 3.64, 5.08, 2.25, 3.76, 9.27, 4.03, 3.24, 3.19, 6.0, 2.17,
    3.0, 7.2, 5.95, 2.74, 0.65, 5.71, 5.82, 2.08, 5.59, 3.17, 2.44, 8.75, 3.54,
    1.72, 3.31, 1.3, 0.78, 2.6, 1.49, 5.63, 1.22, 1.85, 2.91, 5.12, 3.63, 7.14,
    2.02, 1.8, 2.05, 2.65, 1.78, 3.44, 1.77, 7.35, 6.29, 2.79, 7.37, 1.55, 2.18,
    1.24, 5.5, 2.29, 16.13, 6.07, 2.03, 1.92, 1.41, 8.36, 5.52, 2.56, 0.75, 7.6,
    3.61, 1.33, 13.08, 3.87, 4.46, 0.74, 0.78, 4.21, 1.14, 3.83, 1.49, 11.9,
    6.04, 12.52, 1.19, 4.34, 3.25, 1.33, 8.88, 4.58, 4.4, 1.39, 0.76, 2.04,
    6.14, 2.88, 2.09, 6.06, 1.41, 0.92, 3.98, 3.01, 3.31, 12.56, 4.95, 3.02,
    1.5, 5.07, 2.46, 2.18, 11.2, 1.58, 2.87, 7.49, 8.48, 6.7, 5.57, 10.01, 3.03,
    0.7, 4.71, 1.12, 1.53, 7.02, 2.51, 2.49, 2.09, 2.56, 1.09, 1.94, 0.64, 3.84,
    2.74, 2.93, 3.11, 8.07, 1.02, 4.84, 2.27, 3.0, 3.8, 1.1, 1.69, 3.22, 6.02,
    3.14, 0.99, 7.45, 10.71, 2.47, 2.9, 2.44, 2.7, 2.15, 7.3, 2.1,
  ];
  const best = [
    [1, 120.32],
    [2, 78.0],
    [5, 78.0],
    [6, 73.13],
    [10, 73.13],
    [11, 68.25],
    [16, 68.25],
    [17, 62.4],
    [23, 62.4],
    [24, 56.55],
    [31, 56.55],
    [32, 48.75],
    [40, 48.75],
    [41, 39.0],
    [49, 39.0],
    [50, 19.5],
    [57, 19.5],
    [58, 16.58],
    [67, 16.58],
    [68, 14.04],
    [77, 14.04],
    [78, 11.31],
    [94, 11.31],
    [95, 8.78],
    [103, 8.78],
    [104, 5.46],
    [111, 5.46],
    [112, 3.51],
    [119, 3.51],
    [120, 0.0],
    [400, 0.0],
  ];
  const get = (id) => document.getElementById(id);
  const svg = get("trace"),
    slider = get("round"),
    play = get("trace-play");
  const steps = [...get("milestones").children];
  const rounds = steps.map((b) => Number(b.dataset.round));
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let current = 400,
    playing = false,
    started = false,
    visible = false,
    frame,
    previous;
  let x, marker, clip, head;
  function height(round) {
    if (round === 0) return 22;
    return 224 - best.findLast(([r]) => r <= round)[1];
  }
  function layout() {
    const width = svg.clientWidth;
    if (!width) return;
    x = (r) => 43 + ((width - 58) * r) / 400;
    const ticks = width > 480 ? 9 : 5;
    const points = best.map(([r, v]) => [x(r), 224 - v]);
    const ys = [0.86, 0.59, 0.57, 0.55, 0.53, 0.51];
    svg.setAttribute("viewBox", `0 0 ${width} 273`);
    svg.innerHTML = `<defs>
 <clipPath id="progress"><rect width="0" height="246"/></clipPath>
 <linearGradient id="trace-fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2651da" stop-opacity=".23"/><stop offset="1" stop-color="#2651da" stop-opacity=".03"/></linearGradient>
 </defs>
 ${ys
   .map((value, i) => {
     const y = i ? 224 - (value - 0.51) * 1950 : 22;
     return `<text x="29" y="${y + 4}" text-anchor="end">${value.toFixed(2)}</text><path d="M38 ${y}H${x(400)}" stroke="#dae1eb" stroke-dasharray="3 4"/>`;
   })
   .join("")}
 <path d="M37 12V39l5 -3m-10 12l10 -6m-10 12l5 -3V235H${x(400)}" fill="none" stroke="#95a4b6"/>
 ${Array.from({ length: ticks }, (_, i) => {
   const r = (i * 400) / (ticks - 1);
   return `<text x="${x(r)}" y="252" text-anchor="middle">${r}</text>`;
 }).join("")}
 <text x="${x(200)}" y="272" text-anchor="middle">Self-evolution round</text>
 <polyline points="${points.join(" ")}" stroke="#e2e8f4" stroke-width="2" fill="none"/>
 <g clip-path="url(#progress)">
 <g fill="none" stroke="#778697" stroke-opacity=".64">${trialHeights.map((v, i) => `<circle cx="${x(i + 2)}" cy="${224 - v}" r="2.45"/>`).join("")}</g>
 <path d="M${points.join(" L")} V235H${x(1)}Z" fill="url(#trace-fill)"/>
 <polyline points="${points.join(" ")}" stroke="#254dc4" stroke-width="2.6" stroke-linejoin="round" fill="none"/>
 </g>
 <path id="sweep" stroke="#254dc4" opacity=".36" stroke-dasharray="3 3" d="M0 16V235"/>
 <circle id="tip" r="4" fill="#254dc4" stroke="white"/>
 <g id="dots" fill="#d33831" stroke="white" stroke-width="1.5">${rounds.map((r) => `<circle cx="${x(r)}" cy="${height(r)}" r="5.4"/>`).join("")}</g>
 <circle id="halo" r="9" fill="none" stroke="#d33831" opacity=".55"/>`;
    clip = svg.querySelector("rect");
    marker = get("sweep");
    head = get("tip");
    paint();
  }
  function paint() {
    slider.value = current;
    get("round-label").textContent =
      "Round " + String(current).padStart(3, "0") + " / 400";
    play.textContent = playing ? "Pause" : current === 400 ? "Replay" : "Play";
    if (!clip) return;
    clip.setAttribute(
      "width",
      current < 1 ? 0 : x(current) + (current === 400 ? 5 : 0),
    );
    marker.setAttribute("transform", `translate(${x(current)})`);
    marker.style.display = current === 400 ? "none" : "";
    head.setAttribute("cx", x(current));
    head.setAttribute("cy", height(current));
    head.style.display = rounds.includes(current) ? "none" : "";
    const latest = rounds.findLastIndex((r) => r <= current);
    steps.forEach((el, i) => {
      el.setAttribute("aria-current", i === latest ? "step" : "false");
      get("dots").children[i].style.display = i > latest ? "none" : "";
    });
    get("halo").setAttribute("cx", x(rounds[latest]));
    get("halo").setAttribute("cy", height(rounds[latest]));
  }
  function duration() {
    return rounds.includes(current) ? 1150 : current < 120 ? 45 : 13;
  }
  function tick(now) {
    if (previous === undefined) previous = now;
    while (now - previous >= duration()) {
      previous += duration();
      if (++current === 400) {
        playing = false;
        break;
      }
      if (rounds.includes(current)) {
        previous = now;
        break;
      }
    }
    if (playing) frame = requestAnimationFrame(tick);
    if (+slider.value !== current) paint();
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous = undefined;
    if (playing && visible && !document.hidden)
      frame = requestAnimationFrame(tick);
  }
  function setRound(r, run = false) {
    started = true;
    current = r;
    playing = run;
    paint();
    sync();
  }
  play.onclick = () => setRound(current === 400 ? 0 : current, !playing);
  slider.oninput = () => setRound(+slider.value);
  steps.forEach((button, i) => (button.onclick = () => setRound(rounds[i])));
  document.addEventListener("visibilitychange", sync);
  motion.onchange = () => {
    if (motion.matches) setRound(400);
  };
  get("trajectory-player").hidden = false;
  get("milestones").hidden = false;
  layout();
  get("trajectory-poster").hidden = true;
  new ResizeObserver(layout).observe(svg);
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.35;
      if (visible && !started && !motion.matches) setRound(0, true);
      else sync();
    },
    { threshold: [0, 0.35] },
  ).observe(svg);
})();
