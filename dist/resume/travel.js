(() => {
  const travel = document.querySelector("#travel");
  const map = travel.querySelector(".travel-map");
  const atlas = map.querySelector(".travel-atlas");
  const markers = map.querySelector(".travel-markers");
  const controls = map.querySelector(".travel-controls");
  const caption = map.querySelector(".travel-caption");
  const more = travel.querySelector(".travel-more");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const chinese = () => document.documentElement.lang.startsWith("zh");
  const text = (en, zh) => chinese() ? zh : en;
  const previewSize = 8;
  const maxZoom = 18;
  const worldWidth = 3640;
  // The SVG uses tenths of degrees, with the equator at y=0.
  const places = [...travel.querySelectorAll(".travel-places a")].map(link => ({
    link, name: link.querySelector("span"), x: link.dataset.lon * 10, y: link.dataset.lat * -10
  }));
  const world = { x: 0, y: -75, zoom: 1 };
  let view = world;
  let selection = null;
  let group = null;
  let expanded = false;
  let frame;
  let drag;

  function updateDirectory() {
    const visible = group || (expanded ? places : places.slice(0, previewSize));
    for (const place of places) {
      place.link.parentElement.hidden = !visible.includes(place);
      place.link.setAttribute("aria-pressed", String(place === selection));
    }
    more.hidden = !group && places.length <= previewSize;
    more.setAttribute("aria-expanded", String(expanded && !group));
    more.textContent = group ? text("Show all places", "显示所有地点")
      : expanded ? text("View fewer", "收起")
      : text(`View all ${places.length} places`, `查看全部 ${places.length} 个地点`);
    caption.hidden = !selection;
    if (selection) {
      caption.href = selection.link.href;
      caption.textContent = selection.name.textContent + " ↗";
    }
  }

  // Combine nearby locations in screen space. Recompute at each zoom level
  // so dense groups break into individual pins as the visitor gets closer.
  function groupsAt(scale) {
    const groups = places.map(place => ({ x: place.x, y: place.y, items: [place] }));
    const radius = map.clientWidth < 440 ? 27 : 30;
    for (;;) {
      let pair;
      let nearest = radius;
      for (let i = 0; i < groups.length; i++) {
        for (let j = i + 1; j < groups.length; j++) {
          const a = groups[i], b = groups[j];
          const distance = Math.hypot(a.x - b.x, a.y - b.y) * scale;
          if (distance < nearest) {
            nearest = distance;
            pair = [i, j];
          }
        }
      }
      if (!pair) return groups;
      const [i, j] = pair;
      const a = groups[i], b = groups[j];
      const weight = b.items.length / (a.items.length + b.items.length);
      a.x += (b.x - a.x) * weight;
      a.y += (b.y - a.y) * weight;
      a.items.push(...b.items);
      groups.splice(j, 1);
    }
  }

  function drawPins(scale) {
    const pins = groupsAt(scale).map(({ x, y, items }) => {
      const active = items.includes(selection);
      const pin = document.createElement("button");
      pin.type = "button";
      pin.className = "travel-pin";
      pin.classList.toggle("is-current", active);
      const label = items.map(place => place.name.textContent).join(" · ");
      pin.title = label;
      pin.setAttribute("aria-label", items.length === 1 ? label :
        text(`Explore ${items.length} places`, `查看 ${items.length} 个地点`) + " — " + label);
      if (items.length > 1 && !active) pin.textContent = items.length;
      pin.dataset.x = active ? selection.x : x;
      pin.dataset.y = active ? selection.y : y;
      pin.addEventListener("click", () => {
        if (items.length === 1) select(items[0]);
        else showGroup(items);
        map.focus({ preventScroll: true });
      });
      return pin;
    });
    markers.replaceChildren(...pins);
  }

  function paint(next, regroup = false) {
    const w = map.clientWidth, h = map.clientHeight;
    const width = worldWidth / next.zoom;
    const scale = w / width;
    const height = h / scale;
    const limitX = Math.max(0, (worldWidth - width) / 2);
    const limitY = Math.max(0, (1800 - height) / 2);
    const clamp = (n, max) => Math.min(max, Math.max(-max, n));
    view = { x: clamp(next.x, limitX), y: clamp(next.y + 75, limitY) - 75, zoom: next.zoom };
    atlas.setAttribute("viewBox", [view.x - width / 2, view.y - height / 2, width, height].join(" "));
    if (regroup) drawPins(scale);
    for (const pin of markers.children) {
      const x = (pin.dataset.x - view.x) * scale + w / 2;
      const y = (pin.dataset.y - view.y) * scale + h / 2;
      pin.hidden = x < 6 || x > w - 6 || y < 6 || y > h - 6;
      pin.style.left = x + "px";
      pin.style.top = y + "px";
    }
    map.classList.toggle("can-pan", view.zoom > 1);
    controls.querySelector('[data-action="in"]').disabled = view.zoom >= maxZoom;
    controls.querySelector('[data-action="out"]').disabled = view.zoom <= 1;
  }

  function goTo(target) {
    cancelAnimationFrame(frame);
    updateDirectory();
    if (reduceMotion.matches) return paint(target, true);
    const start = performance.now();
    const from = view;
    function step(now) {
      const t = Math.min(1, (now - start) / 410);
      if (t >= 1) return paint(target, true);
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

  function select(place) {
    selection = place;
    if (group && !group.includes(place)) group = null;
    if (!group && places.indexOf(place) >= previewSize) expanded = true;
    goTo({ x: place.x, y: place.y, zoom: Math.max(8, view.zoom) });
    revealMap();
  }

  function revealMap() {
    if (map.getBoundingClientRect().top < 104) {
      map.scrollIntoView({ block: "start", behavior: reduceMotion.matches ? "instant" : "smooth" });
    }
  }

  function showGroup(items) {
    selection = null;
    group = items;
    const xs = items.map(p => p.x), ys = items.map(p => p.y);
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...ys) - Math.min(...ys);
    const span = Math.max(w, h * map.clientWidth / map.clientHeight);
    const zoom = Math.min(maxZoom, Math.max(view.zoom, 2300 / span));
    goTo({ x: Math.min(...xs) + w / 2, y: Math.min(...ys) + h / 2, zoom });
  }

  function reset() {
    group = selection = null;
    goTo(world);
  }

  function zoomBy(factor) {
    const zoom = Math.min(maxZoom, view.zoom * factor);
    if (zoom <= 1) return reset();
    if (factor < 1) group = null;
    // Keep the northern clusters in view on the first zoom in.
    goTo({ ...view, y: view.zoom === 1 ? -300 : view.y, zoom });
  }

  controls.querySelector('[data-action="in"]').onclick = () => zoomBy(2);
  controls.querySelector('[data-action="out"]').onclick = () => zoomBy(0.5);
  controls.querySelector('[data-action="world"]').onclick = reset;
  more.addEventListener("click", () => {
    expanded = group ? true : !expanded;
    if (group || !expanded) {
      reset();
      revealMap();
    } else updateDirectory();
  });

  for (const place of places) {
    const { link } = place;
    link.setAttribute("role", "button");
    link.setAttribute("aria-controls", "travel-map");
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(place);
    });
    link.addEventListener("keydown", event => {
      if (event.key === " ") {
        event.preventDefault();
        link.click();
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
    if (selection || group) {
      group = selection = null;
      updateDirectory();
      drawPins(map.clientWidth * view.zoom / worldWidth);
    }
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
    paint(view, true);
  });
  map.addEventListener("keydown", event => {
    if (event.key === "Escape") return reset();
    if (event.target !== map) return;
    if (event.key === "+" || event.key === "=") return zoomBy(2);
    if (event.key === "-") return zoomBy(0.5);
    const step = 400 / view.zoom;
    const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowDown: [0, step], ArrowUp: [0, -step] }[event.key];
    if (!delta || view.zoom <= 1) return;
    event.preventDefault();
    goTo({ ...view, x: view.x + delta[0], y: view.y + delta[1] });
  });

  const labels = [...travel.querySelectorAll("[data-zh]")].map(node => [node, node.textContent]);
  const controlsWithLabels = [...travel.querySelectorAll("[data-label-zh]")].map(node => [node, node.getAttribute("aria-label")]);
  function localize() {
    for (const [node, en] of labels) node.textContent = text(en, node.dataset.zh);
    for (const [node, en] of controlsWithLabels) {
      node.setAttribute("aria-label", text(en, node.dataset.labelZh));
      if (node.tagName === "BUTTON") node.title = node.getAttribute("aria-label");
    }
    updateDirectory();
    paint(view, true);
  }
  controls.hidden = false;
  atlas.querySelector(".travel-static-pins").remove();
  localize();
  new MutationObserver(localize).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  new ResizeObserver(() => paint(view, true)).observe(map);
})();
