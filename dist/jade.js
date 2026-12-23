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
  const shoreline = new Path2D("M0 712L327 701 330 641H1586V992H0Z");
  let branches, clearSky, departure, clouds, water;
  function prepareScene() {
    branches = pines.map(([x, y, w, h, jointX, jointY, bend]) => ({
      bough: patch(x, y, w, h), x, y, jointX, jointY, bend
    }));
    // Use a neighboring patch of open sky behind the free-flying swallows.
    clearSky = patch(1284, 20, 115, 74);
    lake.append(canvas);
    clouds = createClouds();
    water = createWater();
    lake.after(flight);
    sync();
  }

  // Two passes through the mountains. Cut each cloud off at the crest of
  // the ridge in front of it so that trees and rock faces stay in the clear.
  const upperPass = new Path2D(
    "M750 0H1586V202L1579 207 1573 205 1570 212 1567 207 1563 213 1561 207 " +
    "1558 216 1554 213 1548 220 1544 219 1540 229 1536 225 1531 233 1527 230 " +
    "1523 243 1518 238 1514 245 1509 242 1505 249 1501 244 1498 250 1495 245 " +
    "1491 252 1487 244 1484 251 1479 247 1475 251 1468 244 1463 246 1460 237 " +
    "1457 242 1454 239 1449 243 1446 235 1443 239 1438 233 1434 235 1431 229 " +
    "1428 234 1425 228 1421 237 1417 233 1415 239 1412 235 1405 243 1402 240 " +
    "1398 249 1393 246 1389 255 1386 252 1381 257 1376 264 1371 260 1365 268 " +
    "1355 279 1346 283 1331 309 1323 336 1312 349 1305 344 1288 367 1264 374 " +
    "1250 393 1228 396 1218 414 1205 418 1186 442 1159 449 1109 471 750 535Z"
  );
  const lowerPass = new Path2D(
    "M750 0H1586V470L1561 463 1553 445 1543 462 1536 485 1523 477 1513 456 " +
    "1493 478 1475 496 1450 492 1432 486 1412 506 1395 513 1378 535 1356 541 " +
    "1340 532 1303 566 1276 576 1257 590 1215 591 1111 624 750 634Z"
  );

  // A seamless field of large billows and smaller eddies. Generate it only
  // when Jade Lake is animated, then sample it at different speeds and scales.
  function turbulence() {
    let seed = 814;
    function random() {
      seed = (Math.imul(1664525, seed) + 1013904223) | 0;
      return seed / 2147483648;
    }
    const field = new Float32Array(512 * 512);
    const ease = u => u * u * (3 - 2 * u);
    for (let size = 64, weight = 1; size >= 2; size /= 2, weight *= .59) {
      const n = 512 / size;
      const nodes = Float32Array.from({ length: n * n }, random);
      for (let y = 0; y < 512; y++) {
        const row = Math.floor(y / size) * n;
        const next = (row + n) % nodes.length;
        const v = ease((y % size) / size);
        for (let x = 0; x < 512; x++) {
          const a = Math.floor(x / size), b = (a + 1) % n;
          const u = ease((x % size) / size);
          const top = nodes[row + a] * (1 - u) + nodes[row + b] * u;
          const bottom = nodes[next + a] * (1 - u) + nodes[next + b] * u;
          field[y * 512 + x] += weight * (top * (1 - v) + bottom * v);
        }
      }
    }
    return (x, y) => {
      const ix = Math.floor(x), iy = Math.floor(y);
      const u = x - ix, v = y - iy;
      const a = ix & 511, b = (ix + 1) & 511;
      const row = (iy & 511) * 512, next = ((iy + 1) & 511) * 512;
      return (field[row + a] * (1 - u) + field[row + b] * u) * (1 - v)
           + (field[next + a] * (1 - u) + field[next + b] * u) * v;
    };
  }

  function createClouds() {
    const noise = turbulence();
    const width = lake.clientWidth < 760 ? 320 : 512;
    const height = width * 11 / 16, scale = 640 / width;
    const left = W - 640, top = 102;
    const buffer = document.createElement("canvas");
    buffer.width = width;
    buffer.height = height;
    const brush = buffer.getContext("2d");
    const image = brush.createImageData(width, height);
    const density = new Float32Array(width * height);
    const clamp = v => Math.min(1, Math.max(0, v));
    // Trace the passes in the painting. Each profile follows the land, then
    // opens into the valley. The lower bank thins out in front of the crag.
    const passes = [
      { crest: upperPass, speed: 12, phase: 37, opacity: .91, profile: x => [
        346 - 170 / (1 + Math.exp((1322 - x) / 82)),
        33 + 8 * sin(.019 * x + 2), 1
      ] },
      { crest: lowerPass, speed: 15.5, phase: 236, opacity: .72, profile: x => [
        464 - .090 * (x - 1120) - 9 * sin(.021 * x),
        21 + 6 * cos(.016 * x), 1 - .76 * Math.exp(-(((x - 1300) / 65) ** 2))
      ] }
    ];
    for (const bank of passes) {
      bank.columns = Array.from({ length: width }, (_, i) => {
        const x = left + i * scale;
        const [center, radius, cover] = bank.profile(x);
        return { center: (center - top) / scale, radius: radius / scale, cover: cover * clamp(i * scale / 170) };
      });
    }
    function paint(bank, elapsed) {
      const { columns, speed, phase, opacity, crest } = bank;
      const shift = elapsed * speed;
      const data = image.data;
      density.fill(0);
      data.fill(0);
      for (let i = 10; i < width; i++) {
        const { center, radius, cover } = columns[i];
        const x = i * scale + shift;
        const lift = noise(x * .52, phase + elapsed * 1.4);
        const from = Math.max(14, Math.floor(center - radius * 2));
        const to = Math.min(height, Math.ceil(center + radius * 2));
        for (let j = from; j < to; j++) {
          const y = (j - center) * scale;
          const fine = noise(x * 2.6 + 4 * elapsed, y * 3.25 + phase);
          const body = noise(x * .72 + fine * 6, y * .98 + phase + 11 * lift + elapsed * 1.8);
          const curl = noise(x * 1.54 - 3 * elapsed, y * 1.74 + phase + body * 9);
          const level = (j - center) / radius + lift * .53;
          const amount = .51 - .76 * level * level + .73 * body + .35 * curl + .24 * fine;
          const d = clamp((amount + .2) * .89);
          if (d === 0) continue;
          const index = j * width + i;
          density[index] = d;
          // Look toward the light in the upper left. Thick cloud above
          // shades the interior while newly forming edges catch warm light.
          const shade = .54 * density[index - 4 * width - 3] + .46 * density[index - 14 * width - 10];
          const light = clamp(.64 + .62 * d - .84 * shade);
          const k = index * 4;
          data[k] = 179 + 76 * light;
          data[k + 1] = 196 + 56 * light;
          data[k + 2] = 187 + 53 * light;
          data[k + 3] = 255 * opacity * cover * d * d * (3 - 2 * d);
        }
      }
      brush.putImageData(image, 0, 0);
      ctx.save();
      ctx.clip(crest);
      ctx.drawImage(buffer, left, top, width * scale, height * scale);
      ctx.restore();
    }
    return time => {
      for (const bank of passes) paint(bank, time);
    };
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

  // Work in a perspective water plane. Four directional waves per band give
  // the slope at each point. Short ripples travel more slowly than the swell.
  const surfaceShader = `#version 300 es
    precision highp float;
    uniform sampler2D painting;
    uniform float time;
    in vec2 uv;
    out vec4 color;

    vec2 slope(vec2 p, vec4 kx, vec4 ky, vec4 speed) {
      vec4 crest = cos(kx * p.x + ky * p.y - speed * time);
      return vec2(dot(crest, kx), dot(crest, ky));
    }

    void main() {
      const vec2 size = vec2(1586., 992.);
      vec2 pos = vec2(uv.x * size.x, 640. + uv.y * 352.);
      float x = pos.x;
      float shore = 640. + (72. - .036 * x) * (1. - smoothstep(327., 351., x));
      float depth = pos.y - shore;
      float wet = smoothstep(0., 6., depth);
      vec2 p = vec2(x - 793., -1490.) * 342. / (pos.y - 501.);
      float spacing = length(dFdy(p));

      vec2 swell = slope(p, vec4(.018,-.043,.012,.031), vec4(.047,.035,.069,-.056),
                             vec4(1.68,1.78,2.02,1.89));
      p += 21. * swell;
      vec2 chop = slope(p, vec4(.081,-.11,.043,.125), vec4(.082,.127,.151,-.076),
                            vec4(2.55,3.09,3.01,2.84));
      vec2 fine = slope(p + 3. * chop, vec4(-.176,.127,.255,-.093), vec4(.197,.253,.119,-.318),
                            vec4(3.89,4.04,4.01,4.34));
      vec2 detail = slope(p + fine, vec4(.298,-.442,.19,.524), vec4(.377,.331,-.512,.116),
                            vec4(5.17,5.61,5.58,5.52));

      // Attenuate frequencies smaller than a screen pixel at the far bank.
      vec2 normal = 3.1 * swell + 1.35 * chop * (1. - smoothstep(11.,23.,spacing))
                  + .61 * fine * (1. - smoothstep(6.,14.,spacing))
                  + .30 * detail * (1. - smoothstep(3.,8.,spacing));
      float gust = .95 + .18 * sin(.013 * p.x + .009 * p.y - time * .86);
      normal *= gust * wet;
      float distanceScale = .19 + uv.y;
      vec2 shift = normal * vec2(16., 12.) * distanceScale;
      vec2 sampleAt = pos + shift;
      sampleAt.y = max(shore + 1., sampleAt.y);
      sampleAt.y = 991. - abs(991. - sampleAt.y);
      vec3 lakeColor = texture(painting, sampleAt / size, -.7).rgb;

      // A sloped facet reflects a different piece of the pine or cliff.
      vec2 mirrored = vec2(x, shore - depth) + shift * vec2(1.65, 5.);
      vec3 reflection = texture(painting, mirrored / size, -.5).rgb;
      float sunOffset = (x - 508.) / (124. + uv.y * 90.);
      float sun = exp(-sunOffset * sunOffset);
      vec3 tint = mix(vec3(.11,.36,.32), vec3(.46,.63,.56), 1. - uv.y);
      reflection = mix(reflection, tint, .24 + .14 * uv.y);
      vec3 water = mix(lakeColor, reflection, .19 + .13 * uv.y);

      // Sky-facing slopes pick up the pale sky. Glints gather along the
      // reflected light path, with darker troughs between the crests.
      float facing = normal.y - normal.x * .23;
      water += vec3(.095,.096,.086) * facing;
      float glint = smoothstep(.59, 1.23, facing) * (.24 + .76 * sun);
      water = mix(water, vec3(1.,.977,.848), glint * .78);
      color = vec4(water * wet, wet);
    }
  `;

  function createWater() {
    const surface = document.createElement("canvas");
    surface.className = "lake-water";
    const gl = surface.getContext("webgl2", { antialias: false, depth: false, powerPreference: "low-power" });
    if (!gl) return;
    const program = gl.createProgram();
    function stage(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    stage(gl.VERTEX_SHADER, `#version 300 es
      out vec2 uv;
      void main() {
        vec2 v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
        uv = vec2(v.x, 1. - v.y);
        gl_Position = vec4(v * 2. - 1., 0., 1.);
      }`);
    stage(gl.FRAGMENT_SHADER, surfaceShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn("Jade Lake using Canvas reflections", gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      return;
    }
    gl.useProgram(program);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const time = gl.getUniformLocation(program, "time");
    surface.addEventListener("webglcontextlost", () => {
      surface.remove();
      water = null;
    });
    lake.append(surface);
    return {
      surface,
      resize() {
        surface.width = canvas.width;
        surface.height = Math.round(canvas.height * 352 / H);
        gl.viewport(0, 0, surface.width, surface.height);
      },
      draw(t) {
        gl.uniform1f(time, t - departure);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  }

  // Browsers without WebGL still move the painted reflections. Keep the
  // rocks above the waterline and make nearby waves wider than distant ones.
  function canvasWater(t) {
    ctx.save();
    ctx.clip(shoreline);
    for (let y = 641; y < H; y += 2) {
      const z = (y - 640) / 352;
      const p = 200 / (.4 + z);
      const wave = sin(p * .36 - t * 2.6) + .58 * cos(p * .79 - t * 4.17);
      const dx = (1 + z * 6) * (wave + .43 * sin(p + t * 3.33));
      const sy = Math.min(H - 2, y + z * 4 * wave);
      ctx.globalAlpha = .89 + wave * .06;
      ctx.drawImage(art, 0, sy, W, 2, dx, y, W, 2);
      ctx.globalAlpha = .07 + .08 * wave * wave;
      ctx.fillStyle = wave > 0 ? "#fffce0" : "#22524b";
      ctx.fillRect(0, y, W, 1);
    }
    ctx.restore();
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
    clouds(t - departure);
    trees(t);
    birds(t, mobile);
    if (water) water.draw(t);
    else canvasWater(t);
    breeze(t, mobile);
  }

  function resize() {
    if (!branches || canvas.hidden || !lake.clientWidth) return;
    canvas.width = Math.min(W, Math.round(lake.clientWidth * devicePixelRatio));
    canvas.height = Math.min(H, Math.round(lake.clientHeight * devicePixelRatio));
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    water?.resize();
    flight.width = Math.min(2400, Math.round(flight.clientWidth * devicePixelRatio));
    flight.height = Math.round(132 * Math.min(2, devicePixelRatio));
    sky.setTransform(flight.width / flight.clientWidth, 0, 0, flight.height / 132, 0, 0);
  }

  function sync() {
    cancelAnimationFrame(frame);
    const active = document.body.classList.contains("jade");
    if (!active) sessionStorage.removeItem("jon-jade-flight");
    const still = !active || document.hidden || !motion.matches;
    if (water) water.surface.hidden = still;
    if (still) {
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
