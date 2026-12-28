// Apply the saved sky before the page content paints.
const portfolioSky = (() => {
  // Each stop describes the same scene from the zenith down to the foothills.
  // The cloud shadow, sunlit edges and calendar inks share the hour's light.
  const colors = ["sky-top", "sky-mid", "sky-base", "far", "near", "cloud-shade", "cloud-light", "glow", "activity-high", "activity-mid"];
  const stops = [
    [ 6, "797bb4 eba2a1 ffe4ad bd7e8a 373557 b17388 ffd59e ff9658 98391b eeaa70"],
    [ 7, "809fce ffc497 ffedc2 b78e99 364562 c48f92 fff2bf ffab57 984118 f2b574"],
    [ 9, "73b1e8 b7dcf3 ffeece 7899b6 29476b 91aec3 fffdf0 ffd287 196486 85c8d6"],
    [12, "508fd2 a4d5f8 f1f7f5 7a9fc3 223f63 8daeca ffffff fff2bd 194da6 92b8e9"],
    [15, "629bd3 b3d7f3 fff3db 82a1b8 223f63 8da4be fffbf2 ffdf99 215c92 8fbde3"],
    [17, "839ccf f1c6a2 ffe3ae ab858a 3e415e b48c94 ffe3b3 ffad52 984512 f1b474"],
    [18, "787da9 f69979 ffc889 b16c75 3b3457 985f78 ffc689 ff7941 aa3c25 f7a57a"],
    [19, "595887 dd7789 ffa26a 995e7c 312b50 824970 ffad75 ff632b 962748 ed93a2"],
    [20, "273058 816194 f08a72 68547c 1e2749 4d456b f2a38d f98769 ffbd96 86455e"],
    [21, "101d42 384777 957c9d 636399 111c3b 283665 9a9bc9 bbd2ff ddbeff 63518a"],
    [22, "0a1531 203963 465988 7086b8 0b1831 15284b 799acb a7c8ff b9ceff 415986"],
    [24, "050b1c 102143 344975 637caa 071329 101b38 5b79ab 9dbfff a8e1ee 295774"]
  ].map(([hour, row]) => ({
    hour, palette: row.split(" ").map(hex => hex.match(/../g).map(c => parseInt(c, 16)))
  }));

  let lakeActive = false;

  function readJade() {
    return localStorage.getItem("jon-landscape") === "jade";
  }

  function apply(hour, jade = lakeActive) {
    // Use daylight underneath the lake without touching the saved Pacific hour.
    if (jade) hour = 12;
    const nextIndex = stops.findIndex(stop => stop.hour >= hour);
    const next = stops[nextIndex];
    const prev = stops[Math.max(0, nextIndex - 1)];
    const blend = (hour - prev.hour) / (next.hour - prev.hour || 1);
    const style = document.documentElement.style;
    colors.forEach((name, i) => {
      const rgb = prev.palette[i].map((c, j) => Math.round(c + (next.palette[i][j] - c) * blend));
      style.setProperty("--" + name, "rgb(" + rgb.join(", ") + ")");
    });

    const night = hour >= 20;
    const elevation = Math.max(0, Math.sin(Math.PI * (hour - 6) / 13));
    style.setProperty("--sun-height", (52 - 33 * elevation) + "%");
    style.setProperty("--moon-height", (47 - Math.max(0, hour - 19) * 5.5) + "%");
    style.setProperty("--starlight", Math.min(1, Math.max(0, (hour - 19) / 3)));
    document.body.classList.toggle("night", night);
    if (lakeActive !== jade) {
      lakeActive = jade;
      document.body.classList.toggle("jade", jade);
      document.dispatchEvent(new Event("landscapechange"));
    }
    return night;
  }

  function readHour() {
    const saved = localStorage.getItem("jon-sky-hour");
    const hour = saved?.trim() ? Number(saved) : NaN;
    if (Number.isInteger(hour) && hour >= 0 && hour <= 24) {
      // Map old overnight selections to the nearest end of the shorter dial.
      return hour < 3 ? 24 : Math.max(6, hour);
    }
    const pacific = Number(new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Los_Angeles", hour: "numeric", hourCycle: "h23"
    }).format(new Date()));
    return pacific < 6 ? 24 : pacific;
  }

  function start() {
    // Keep the first frame blank until the portrait's drawing mask is ready.
    if (matchMedia("(prefers-reduced-motion: no-preference)").matches) {
      document.documentElement.classList.add("portrait-pending");
      window.addEventListener("load", () => document.documentElement.classList.remove("portrait-pending"), { once: true });
    }

    // Keep the sky and mountain mist in phase between pages, preserving CSS delays.
    // A new document and a restored history entry can have different timelines.
    const sky = document.querySelector(".sky");
    function syncBreathing() {
      // The document timeline starts at performance.timeOrigin. Using it directly
      // keeps a slow first frame from introducing a phase offset.
      for (const animation of sky.getAnimations({ subtree: true })) {
        if (!animation.animationName) continue;
        const { duration, direction } = animation.effect.getTiming();
        const period = direction === "alternate" ? duration * 2 : duration;
        animation.startTime = -(performance.timeOrigin % period);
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

    apply(readHour(), readJade());
    restoreHalo();
    syncBreathing();
    document.addEventListener("landscapechange", syncBreathing);
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", syncBreathing);
  }

  return { start, apply, readHour, readJade };
})();
