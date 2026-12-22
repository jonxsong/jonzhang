// Apply the saved sky before the page content paints.
const portfolioSky = (() => {
  const skyKeyframes = [
    { hour: 0, top: "#050713", mid: "#111827", base: "#080c15", one: "#26335d", two: "#19245c", three: "#33416f" },
    { hour: 5, top: "#20295a", mid: "#8a6b78", base: "#f0a66d", one: "#f2b47f", two: "#75598d", three: "#e99c89" },
    { hour: 7, top: "#f39a7e", mid: "#f8cfa4", base: "#edf6ff", one: "#fff0cf", two: "#e69b9c", three: "#b9ddff" },
    { hour: 12, top: "#73b8ff", mid: "#cfe8ff", base: "#f7f7f2", one: "#ffffff", two: "#4b9dff", three: "#b7ebff" },
    { hour: 17, top: "#81bdf6", mid: "#f6c69c", base: "#fff3d2", one: "#fff5d8", two: "#ed9d7f", three: "#f7d2a2" },
    { hour: 19, top: "#5966ae", mid: "#e78384", base: "#ffd5ad", one: "#f7b5a0", two: "#4d4f9c", three: "#ef8b91" },
    { hour: 22, top: "#111936", mid: "#20244d", base: "#0b1020", one: "#33406a", two: "#172358", three: "#263157" },
    { hour: 24, top: "#050713", mid: "#111827", base: "#080c15", one: "#26335d", two: "#19245c", three: "#33416f" }
  ];

  function hexToRgb(hex) {
    const value = parseInt(hex.slice(1), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  }

  function mixColor(a, b, amount) {
    const start = hexToRgb(a);
    const end = hexToRgb(b);
    const values = start.map((value, index) => Math.round(value + (end[index] - value) * amount));
    return `rgb(${values.join(", ")})`;
  }

  function apply(hour) {
    const current = skyKeyframes.find((frame, index) => hour >= frame.hour && hour <= skyKeyframes[index + 1]?.hour) || skyKeyframes[0];
    const next = skyKeyframes[skyKeyframes.indexOf(current) + 1] || skyKeyframes[0];
    const amount = (hour - current.hour) / (next.hour - current.hour || 1);
    const root = document.documentElement;
    root.style.setProperty("--sky-top", mixColor(current.top, next.top, amount));
    root.style.setProperty("--sky-mid", mixColor(current.mid, next.mid, amount));
    root.style.setProperty("--sky-base", mixColor(current.base, next.base, amount));
    root.style.setProperty("--orb-one", mixColor(current.one, next.one, amount));
    root.style.setProperty("--orb-two", mixColor(current.two, next.two, amount));
    root.style.setProperty("--orb-three", mixColor(current.three, next.three, amount));
    const night = hour < 6 || hour >= 20;
    // The sun peaks at noon and the moon peaks at midnight.
    const distanceFromPeak = night ? Math.min(hour, 24 - hour) : Math.abs(hour - 12);
    root.style.setProperty("--disc-height", (24 + 18 * (distanceFromPeak / 7) ** 2) + "%");
    document.body.classList.toggle("night", night);
    document.body.classList.toggle("twilight", night && hour >= 2 && hour < 22);
    return night;
  }

  function readHour() {
    const hour = Number(localStorage.getItem("jon-sky-hour"));
    if (Number.isInteger(hour) && hour >= 0 && hour <= 23) return hour;
    return Number(new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Los_Angeles", hour: "numeric", hourCycle: "h23"
    }).format(new Date()));
  }

  function start() {
    // Keep the sky and mountain mist in phase between pages, preserving CSS delays.
    // A new document and a restored history entry can have different timelines.
    const sky = document.querySelector(".sky");
    function syncBreathing() {
      // The document timeline starts at performance.timeOrigin. Using it directly
      // keeps a slow first frame from introducing a phase offset.
      for (const animation of sky.getAnimations({ subtree: true })) {
        if (!["sky-breathe", "ridge-mist"].includes(animation.animationName)) continue;
        const { duration } = animation.effect.getTiming();
        animation.startTime = -(performance.timeOrigin % duration);
      }
    }

    const halo = sky.querySelector(".sky-halo");
    const motion = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    function moveHalo(x, y) {
      halo.style.setProperty("--halo-x", x + "px");
      halo.style.setProperty("--halo-y", y + "px");
    }

    function restoreHalo() {
      if (!motion.matches) return;
      const saved = sessionStorage.getItem("jon-sky-glow");
      if (!saved) return;
      let coords;
      try { coords = JSON.parse(saved); } catch { return; }
      if (!Array.isArray(coords) || coords.length !== 4 || !coords.every(Number.isFinite)) return;
      const [x, y, targetX, targetY] = coords;
      // Continue from the glow's rendered position, even mid-transition.
      halo.style.transition = "none";
      moveHalo(x, y);
      halo.getBoundingClientRect();
      halo.style.removeProperty("transition");
      moveHalo(targetX, targetY);
    }

    window.addEventListener("pointermove", event => {
      if (motion.matches && event.pointerType !== "touch") moveHalo(event.clientX, event.clientY);
    }, { passive: true });
    window.addEventListener("pagehide", () => {
      if (!motion.matches) return;
      const { left, top, width, height } = halo.getBoundingClientRect();
      const x = left + width / 2, y = top + height / 2;
      const tx = parseFloat(halo.style.getPropertyValue("--halo-x"));
      const ty = parseFloat(halo.style.getPropertyValue("--halo-y"));
      sessionStorage.setItem("jon-sky-glow", JSON.stringify([x, y, isNaN(tx) ? x : tx, isNaN(ty) ? y : ty]));
    });
    window.addEventListener("pageshow", event => {
      if (event.persisted) {
        syncBreathing();
        restoreHalo();
      }
    });

    apply(readHour());
    restoreHalo();
    syncBreathing();
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", syncBreathing);
  }

  return { start, apply, readHour };
})();
