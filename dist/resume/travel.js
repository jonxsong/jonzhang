(() => {
  const travel = document.querySelector("#travel");
  const map = travel.querySelector(".travel-map");
  const atlas = map.querySelector(".travel-atlas");
  const controls = map.querySelector(".travel-controls");
  const detail = travel.querySelector(".travel-selection");
  const caption = detail.querySelector(".travel-caption");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const zoomLevels = [1, 2, 4, 8, 16, 18];
  const maxZoom = zoomLevels.at(-1);
  const worldWidth = 3640;
  // The SVG uses tenths of degrees, with the equator at y=0.
  const places = [...map.querySelectorAll(".travel-pin")].map(pin => ({
    pin, x: pin.dataset.lon * 10, y: pin.dataset.lat * -10
  }));
  const world = { x: 0, y: -75, zoom: 1 };
  // Keep a destination in frame when zooming from the world view with no selection.
  const distanceToCenter = p => Math.hypot(p.x - world.x, p.y - world.y);
  const firstCenter = places.reduce((a, b) => distanceToCenter(a) < distanceToCenter(b) ? a : b);
  let view = world;
  let target = world;
  let selection = null;
  let frame;
  let drag;

  function select(place) {
    selection = place;
    for (const { pin } of places) pin.setAttribute("aria-pressed", String(pin === place?.pin));
    detail.hidden = !place;
    caption.querySelector(".travel-name").textContent = place ? place.pin.getAttribute("aria-label") : "";
    if (!place) return;
    caption.href = place.pin.href;
    caption.querySelector("use").setAttribute("href", "/resume/scenes.svg#" + place.pin.dataset.scene);
  }

  // Keep a permanent dot for each place. Only move dots that would overlap
  // in screen space, leaving the underlying coordinates intact for zooming.
  function positionPins(w, h, scale) {
    const gap = 11;
    const edge = 6;
    const left = controls.offsetLeft - edge;
    const top = controls.offsetTop - edge;
    const points = [];
    for (const { pin, x, y } of places) {
      const px = (x - view.x) * scale + w / 2;
      const py = (y - view.y) * scale + h / 2;
      pin.hidden = px < 0 || px > w || py < 0 || py > h;
      if (!pin.hidden) points.push({ pin, x: px, y: py });
    }

    for (let pass = 0; pass < 32; pass++) {
      let moved = false;
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        for (let j = i + 1; j < points.length; j++) {
          const b = points[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const distance = Math.hypot(dx, dy);
          if (distance >= gap - 0.01) continue;
          const shift = (gap - distance) / 2;
          const sx = distance ? dx / distance * shift : shift;
          const sy = distance ? dy / distance * shift : 0;
          a.x -= sx;
          a.y -= sy;
          b.x += sx;
          b.y += sy;
          moved = true;
        }
        // Keep near-edge dots clear of the crop and the zoom controls.
        const x = a.x, y = a.y;
        a.x = Math.max(edge, Math.min(w - edge, x));
        a.y = Math.max(edge, Math.min(h - edge, y));
        if (a.x > left && a.y > top) {
          if (a.x - left < a.y - top) a.x = left;
          else a.y = top;
        }
        if (x !== a.x || y !== a.y) moved = true;
      }
      if (!moved) break;
    }
    for (const { pin, x, y } of points) {
      pin.style.left = x + "px";
      pin.style.top = y + "px";
    }
  }

  function paint(next) {
    const w = map.clientWidth, h = map.clientHeight;
    const width = worldWidth / next.zoom;
    const scale = w / width;
    const height = h / scale;
    const limitX = Math.max(0, (worldWidth - width) / 2);
    const limitY = Math.max(0, (1800 - height) / 2);
    const clamp = (n, max) => Math.min(max, Math.max(-max, n));
    view = { x: clamp(next.x, limitX), y: clamp(next.y + 75, limitY) - 75, zoom: next.zoom };
    atlas.setAttribute("viewBox", [view.x - width / 2, view.y - height / 2, width, height].join(" "));
    positionPins(w, h, scale);
    map.classList.toggle("can-pan", view.zoom > 1);
  }

  function setTarget(next) {
    target = next;
    controls.querySelector('[data-action="in"]').disabled = target.zoom >= maxZoom;
    controls.querySelector('[data-action="out"]').disabled = target.zoom <= 1;
  }

  function goTo(next) {
    cancelAnimationFrame(frame);
    setTarget(next);
    if (reduceMotion.matches) return paint(target);
    const start = performance.now();
    // The animation starts from the current frame if a previous zoom was interrupted.
    const from = view;
    function step(now) {
      const t = Math.min(1, (now - start) / 410);
      if (t >= 1) return paint(target);
      const ease = t * t * (3 - 2 * t);
      paint({
        x: from.x + (target.x - from.x) * ease,
        y: from.y + (target.y - from.y) * ease,
        zoom: from.zoom * (target.zoom / from.zoom) ** ease
      });
      frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  }

  function reset() {
    select(null);
    goTo(world);
  }

  function zoomBy(direction) {
    // Follow the same steps in both directions, including rapid clicks during a transition.
    const zoom = direction > 0
      ? zoomLevels.find(level => level > target.zoom) ?? maxZoom
      : zoomLevels.findLast(level => level < target.zoom) ?? 1;
    if (zoom === 1) return reset();
    const center = selection || (target.zoom === 1 ? firstCenter : target);
    goTo({ x: center.x, y: center.y, zoom });
  }

  controls.querySelector('[data-action="in"]').onclick = () => zoomBy(1);
  controls.querySelector('[data-action="out"]').onclick = () => zoomBy(-1);
  controls.querySelector('[data-action="world"]').onclick = reset;
  detail.querySelector(".travel-clear").onclick = () => {
    selection?.pin.focus({ preventScroll: true });
    select(null);
  };

  for (const place of places) {
    const { pin } = place;
    pin.setAttribute("role", "button");
    pin.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(place === selection ? null : place);
      if (selection && detail.getBoundingClientRect().bottom > window.innerHeight) {
        detail.scrollIntoView({ block: "nearest", behavior: reduceMotion.matches ? "instant" : "smooth" });
      }
    });
    pin.addEventListener("keydown", event => {
      if (event.key === " ") {
        event.preventDefault();
        pin.click();
      }
    });
  }

  // Leave normal page scrolling alone at world scale.
  map.tabIndex = 0;
  map.addEventListener("pointerdown", event => {
    if (view.zoom <= 1 || event.button !== 0 || !event.isPrimary || event.target.closest("button,a")) return;
    cancelAnimationFrame(frame);
    drag = { view, x: event.clientX, y: event.clientY };
    map.setPointerCapture(event.pointerId);
  });
  map.addEventListener("pointermove", event => {
    if (!drag || !map.hasPointerCapture(event.pointerId)) return;
    if (selection) select(null);
    const units = worldWidth / (drag.view.zoom * map.clientWidth);
    paint({
      ...drag.view,
      x: drag.view.x + (drag.x - event.clientX) * units,
      y: drag.view.y + (drag.y - event.clientY) * units
    });
  });
  map.addEventListener("lostpointercapture", () => {
    if (!drag) return;
    drag = null;
    setTarget(view);
  });
  map.addEventListener("keydown", event => {
    if (event.key === "Escape") return reset();
    if (event.key === "+" || event.key === "=") return zoomBy(1);
    if (event.key === "-") return zoomBy(-1);
    const step = 400 / view.zoom;
    const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowDown: [0, step], ArrowUp: [0, -step] }[event.key];
    if (!delta || view.zoom <= 1) return;
    event.preventDefault();
    select(null);
    goTo({ ...view, x: view.x + delta[0], y: view.y + delta[1] });
  });

  const labels = [...travel.querySelectorAll("[data-zh]")].map(node => [node, node.textContent]);
  const controlsWithLabels = [...travel.querySelectorAll("[data-label-zh]")].map(node => [node, node.getAttribute("aria-label")]);
  function localize() {
    const chinese = document.documentElement.lang.startsWith("zh");
    for (const [node, en] of labels) node.textContent = chinese ? node.dataset.zh : en;
    for (const [node, en] of controlsWithLabels) {
      node.setAttribute("aria-label", chinese ? node.dataset.labelZh : en);
      if (node.tagName === "BUTTON") node.title = node.getAttribute("aria-label");
    }
    select(selection);
  }
  controls.hidden = false;
  localize();
  paint(world);
  setTarget(world);
  new MutationObserver(localize).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  new ResizeObserver(() => paint(view)).observe(map);
})();
