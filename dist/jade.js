// Jade Lake. Painting coordinates keep the shoreline and branch joints aligned
// with the same view on a wide screen or a shorter mobile foreground.
(() => {
  const lake = document.querySelector(".jade-lake");
  if (!lake) return;
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const { sin, cos, PI } = Math;
  const W = 1586, H = 992;
  const art = new Image();
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const flight = document.createElement("canvas");
  flight.className = "lake-flight";
  const sky = flight.getContext("2d");
  if (!ctx || !sky) return;

  // Soft edges let a moving bough blend into the fixed trunk at its joint.
  function patch(x, y, width, height) {
    const surface = document.createElement("canvas");
    surface.width = width;
    surface.height = height;
    const brush = surface.getContext("2d");
    brush.drawImage(art, -x, -y);
    brush.globalCompositeOperation = "destination-in";
    for (const [dx, dy] of [[width, 0], [0, height]]) {
      const edge = brush.createLinearGradient(0, 0, dx, dy);
      const feather = Math.min(.24, 10 / (dx || dy));
      edge.addColorStop(0, "transparent");
      edge.addColorStop(feather, "black");
      edge.addColorStop(1 - feather, "black");
      edge.addColorStop(1, "transparent");
      brush.fillStyle = edge;
      brush.fillRect(0, 0, width, height);
    }
    return surface;
  }

  // Each tree has a stiffer crown and independent, more flexible outer limbs.
  const pines = [
    // source box, then joint and bend in radians
    [24, 310, 174, 68, 109, 369, .023],
    [137, 362, 154, 59, 151, 402, .036],
    [0, 373, 99, 57, 89, 411, -.029],
    [96, 413, 74, 37, 104, 430, .044],
    [119, 450, 140, 58, 168, 502, .029],
    [89, 474, 77, 45, 159, 502, -.028],
    [168, 507, 109, 48, 212, 549, .027],
    [233, 537, 82, 39, 244, 552, .039]
  ];
  let branches, clearSky, departure;
  function prepareScene() {
    branches = pines.map(([x, y, w, h, jointX, jointY, bend]) => ({
      bough: patch(x, y, w, h), x, y, jointX, jointY, bend
    }));
    // Use a neighboring patch of open sky behind the free-flying swallows.
    clearSky = patch(1284, 20, 115, 74);
    lake.append(canvas);
    lake.after(flight);
    sync();
  }

  function wind(t) {
    return .58 * sin(t * 1.56) + .25 * sin(2.72 * t + .6) + .17 * cos(4.25 * t);
  }

  function trees(t) {
    for (const { bough, x, y, jointX, jointY, bend } of branches) {
      // A gust reaches the outer branches first. The needles flutter faster.
      const phase = t - x * .002 - y * .001;
      const angle = bend * (wind(phase) + .14 * sin(phase * 6.1 + x));
      ctx.save();
      ctx.translate(jointX, jointY);
      ctx.rotate(angle);
      ctx.drawImage(bough, x - jointX, y - jointY);
      ctx.restore();
    }
  }

  // Near and far wings flex at the wrist. Between short bursts of wingbeats
  // the birds bank on the air current with wings extended.
  function swallow(x, y, size, t, tilt) {
    const flapping = Math.max(0, sin(t * 1.65)) ** 2;
    const beat = t * 22;
    const lift = flapping * sin(beat);
    const tip = flapping * sin(beat - .95);
    sky.save();
    sky.translate(x, y);
    sky.rotate(tilt);
    sky.scale(size, size);
    sky.fillStyle = "#1c3935";
    for (const side of [-1, 1]) {
      const elbow = side * 3.8 - 3.6 * lift;
      const wingtip = side * (10 + 1.2 * cos(t)) - 9 * tip;
      sky.beginPath();
      sky.moveTo(-4, 0);
      sky.quadraticCurveTo(-2, elbow * 1.6, 8 + 2 * tip, wingtip);
      sky.quadraticCurveTo(3, elbow, 2.6, 0);
      sky.fill();
    }
    sky.beginPath();
    sky.moveTo(-7.5, 0);
    sky.quadraticCurveTo(-4.5, -2.8, 2, -.6);
    sky.lineTo(9, -2.6);
    sky.lineTo(5.3, 0);
    sky.lineTo(9, 2.6);
    sky.quadraticCurveTo(3, .4, -.2, 1.6);
    sky.quadraticCurveTo(-4, 2.1, -7.5, 0);
    sky.fill();
    sky.restore();
  }

  const flock = [[0, 0, 1], [53, 15, .78], [92, -12, .88]];
  function birds(t, mobile) {
    // On a phone the lake sits below the copy. Keep the flight path up in the
    // sky, with enough space between the controls and the introduction.
    const width = flight.clientWidth;
    const elapsed = t - departure;
    const phase = ((elapsed + 5) % 36) / 36;
    const u = 1.07 - 1.28 * phase;
    const altitude = mobile ? 89 + 5 * sin(t * .8)
      : 44 + 38 * sin(PI * phase) + 9 * sin(t * .8);
    const scale = Math.min(1.28, Math.max(.72, width / 1300));
    sky.clearRect(0, 0, width, 132);
    sky.globalAlpha = mobile ? .95 : .96 - .45 * Math.exp(-(((u - .47) / .2) ** 4));
    flock.forEach(([dx, dy, size], i) => {
      const time = t + i * 1.37;
      const x = u * width + scale * (dx + 6 * sin(time * .56));
      const y = altitude + scale * (dy + 5 * sin(time * .9));
      swallow(x, y, scale * size, time, -.2 * cos(time * .8) + .06);
    });
  }

  // Reflections of the actual shore, broken into wave crests. The foreshortened
  // waves near the far bank are much finer than those nearest the viewer.
  function water(t) {
    const gust = wind(t - .85);
    for (let i = 1; i < 116; i++) {
      const z = i / 116;
      const wave = sin(i * 1.47 - t * 2.08) + .55 * sin(i * .72 + t * 1.48);
      const y = 641 + 351 * z ** 1.53 + z * wave;
      const reflected = 640 - (y - 640) * .87 + (5 + 12 * z) * wave;
      const x = y < 714 ? 330 : 0;
      const height = .65 + z * 1.9;
      ctx.globalAlpha = (.065 + .095 * z) * (.93 + gust * .22);
      ctx.drawImage(art, x, reflected, W - x, 2.2, x, y, W - x, height);
    }
    // Thin, tapering glints form where two families of ripples meet the light.
    for (let i = 1; i <= 190; i++) {
      const z = (i * .618034) % 1;
      const x = (i * 431.77) % W + 10 * sin(i + t * .44);
      const y = 644 + z * 348 + 1.9 * z * sin(i + t);
      if (x < 340 && y < 717) continue;
      const shine = (.5 + .5 * cos(i * 3.2 + t * (.73 + z))) ** 3;
      const span = (4 + 19 * z) * (.6 + .7 * shine);
      ctx.globalAlpha = (.095 + .38 * shine) * (1 + .2 * gust);
      ctx.fillStyle = i % 5 === 0 ? "#255f58" : "#fffbe2";
      ctx.beginPath();
      ctx.ellipse(x, y, span, .34 + .68 * z, 0, 0, PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function breeze(t, mobile) {
    // Sparse pollen follows a gust out of the trees, away from the reading column.
    for (let i = 0; i < 29; i++) {
      const phase = (t * (.038 + .003 * (i % 5)) + i * .618) % 1;
      const x = (i % 2 ? .77 : -.02) + .27 * phase;
      const y = .33 + .32 * ((i * .737) % 1) + .024 * sin(t * .9 + i);
      ctx.fillStyle = i % 4 ? "#fff6b2" : "#88a14b";
      ctx.globalAlpha = .72 * sin(PI * phase) ** 2;
      ctx.beginPath();
      ctx.ellipse(x * W + 8 * wind(t - x), y * H, (mobile ? 4 : 2) + i % 3, mobile ? 2 : 1, sin(i + t), 0, PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  let frame = 0, last = 0;
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < 1000 / 30 - 1) return;
    last = now;
    // Use a shared clock on all pages, including back/forward cache restores.
    const t = (performance.timeOrigin + now) / 1000;
    const mobile = lake.clientWidth <= 780;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(clearSky, 1394, 20);
    trees(t);
    birds(t, mobile);
    water(t);
    breeze(t, mobile);
  }

  function resize() {
    if (!branches || canvas.hidden || !lake.clientWidth) return;
    canvas.width = Math.min(W, Math.round(lake.clientWidth * devicePixelRatio));
    canvas.height = Math.min(H, Math.round(lake.clientHeight * devicePixelRatio));
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    flight.width = Math.min(2400, Math.round(flight.clientWidth * devicePixelRatio));
    flight.height = Math.round(132 * Math.min(2, devicePixelRatio));
    sky.setTransform(flight.width / flight.clientWidth, 0, 0, flight.height / 132, 0, 0);
  }

  function sync() {
    cancelAnimationFrame(frame);
    const active = document.body.classList.contains("jade");
    if (!active) sessionStorage.removeItem("jon-jade-flight");
    if (!active || document.hidden || !motion.matches) {
      canvas.hidden = flight.hidden = true;
      return;
    }
    if (!branches) {
      if (!art.src) {
        art.onload = prepareScene;
        art.src = "/assets/jade-lake.webp";
      }
      return;
    }
    // Continue the same crossing when opening Projects or Upstream.
    departure = Number(sessionStorage.getItem("jon-jade-flight")) || Date.now() / 1000;
    sessionStorage.setItem("jon-jade-flight", String(departure));
    canvas.hidden = flight.hidden = false;
    resize();
    last = -Infinity;
    draw(performance.now());
  }

  new ResizeObserver(resize).observe(lake);
  motion.addEventListener("change", sync);
  document.addEventListener("landscapechange", sync);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pagehide", () => cancelAnimationFrame(frame));
  window.addEventListener("pageshow", sync);
  sync();
})();
