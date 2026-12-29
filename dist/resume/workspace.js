// The wrist targets are in drawing coordinates. The elbow follows the reach,
// with less travel than the hand so the upper arm stays attached to the shoulder.
(() => {
  const desk = document.querySelector(".home-workspace");
  const get = id => desk.querySelector("#desk-" + id);
  const left = get("left-hand");
  const right = get("right-hand");
  const fingers = [...desk.querySelectorAll(".digit")];
  const roots = fingers.map(finger => finger.getAttribute("transform"));
  const mouse = get("mouse-device");
  const pointer = get("pointer");
  const check = desk.querySelector(".desk-check");
  const sleeve = get("sleeve");
  const contour = get("arm-contour");
  const folds = get("arm-folds");
  const hatching = get("arm-hatching");
  const cuff = get("cuff");
  const { sin, cos, round } = Math;

  function place(element, x, y, angle = 0) {
    element.setAttribute("transform", `translate(${round(x)} ${round(y)}) rotate(${round(angle)})`);
  }

  function arm(x, y, reach) {
    const ex = 411 + round(124 * reach);
    const ey = 547 + round(6 * reach + (y - 537) * .34);
    const mid = round((ex + x) / 2);
    // The same moving contour cuts out the sleeve behind its crosshatching.
    const seam = `M318 405 Q${ex-93} ${ey-69} ${ex-51} ${ey+9}
      Q${ex-35} ${ey+55} ${ex+17} ${ey+52}
      Q${mid+8} ${ey+65} ${x+12} ${y+25}
      Q${x+18} ${y-1} ${x-10} ${y-25}
      Q${mid} ${ey-14} ${ex+38} ${ey-43}
      Q${ex+10} ${ey-127} 434 394`;
    sleeve.setAttribute("d", seam + " Z");
    contour.setAttribute("d", seam);
    cuff.setAttribute("d", `M${x-32} ${y-19}q24 15 21 54l23-10q6-26-22-50Z`);
    folds.setAttribute("d", `M${ex-39} ${ey+22}q31-11 67-64m-45 73q37-19 46-48m9-5q1 24-20 59M${mid+16} ${ey-13}q15 18-14 45`);
    hatching.setAttribute("d", `M${ex-33} ${ey+31}q49-38 57-65q-6 36-57 65
      M${ex-24} ${ey+43}Q${mid} ${ey+36} ${x-19} ${y+6}
      Q${mid} ${ey+65} ${ex+12} ${ey+51}Z
      M${ex-59} ${ey-19}Q${ex-38} ${ey-51} ${ex+23} ${ey-73}
      Q${ex-35} ${ey-38} ${ex-59} ${ey-19}Z
      M332 429Q371 391 407 374Q377 397 339 450Z
      M${ex-52} ${ey-36}Q${ex-35} ${ey-78} ${ex+15} ${ey-92}Q${ex-27} ${ey-66} ${ex-52} ${ey-36}Z`);
  }

  const ease = x => .5 - .5 * cos(Math.PI * Math.min(1, Math.max(0, x)));
  const beats = [1.6, 2.4, 2.1, 1.4, 1.3, 2.2, 2.6, 1.7];
  function pose(t) {
    const reach = ease((t - 4.7) / .56) - ease((t - 7.24) / .56);
    const lift = 45 * sin(Math.PI * reach);
    const typing = 1 - ease((t - 4.48) / .21) + ease((t - 7.8) / .22);
    const mouseTime = Math.min(1.98, Math.max(0, t - 5.26));
    const dx = -19 * sin(mouseTime * 5) * sin(mouseTime * Math.PI / 1.98);
    const dy = 10 * sin(mouseTime * 6.347);
    const click = ease((t - 6.16) / .09) - ease((t - 6.25) / .12);
    const x = 582 + typing * 13 * sin(t * 6.3) + reach * (205 + dx);
    const y = 537 - lift + typing * (6 * sin(t * 15) + 5 * cos(t * 9)) + reach * (8 + dy);
    arm(round(x), round(y), reach);
    place(right, x, y, -23 - 2 * reach + 4 * typing * cos(t * 11));
    place(left, 462 + 19 * reach + 12 * typing * sin(t * 5), 499 - 14 * reach + typing * (8 * sin(t * 14 + 1) - 4), -13 + 5 * typing * sin(t * 9));
    place(mouse, 840 + dx, 531 + dy);
    place(pointer, 938 + dx * 3.4, 271 + dy * 4.1);
    pointer.style.opacity = String(reach);
    // Complete the flow on the monitor as the index finger clicks the mouse.
    check.style.strokeDashoffset = reduced.matches ? "0" : String(1 - ease((t - 6.21) / .36) + ease((t - 9.4) / .52));
    fingers.forEach((finger, i) => {
      const press = Math.max(0, sin(t * Math.PI * 2 * beats[i] + i * 4));
      const bend = typing * (10 - 36 * press) + (i < 4 ? 0 : 13 * reach + (i === 5 ? click * 15 : 0));
      finger.setAttribute("transform", roots[i] + " rotate(" + round(bend) + ")");
    });
  }

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;
  let frame, previous = 0, elapsed = 0;
  function tick(now) {
    if (now - previous >= 32) {
      elapsed = (elapsed + Math.min(now - previous, 60)) % 10000;
      previous = now;
      pose(elapsed / 1000);
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (reduced.matches) pose(0);
    else if (visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(desk);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
})();
