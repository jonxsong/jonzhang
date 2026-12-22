(() => {
  const calendar = document.querySelector(".activity-calendar");
  const days = Array.from(calendar.querySelectorAll("button"));
  const chart = document.querySelector(".activity-bars");
  const bars = Array.from(chart.children);
  const month = days.slice(-bars.length);
  const tip = document.createElement("div");
  tip.className = "activity-tip";
  tip.hidden = true;
  document.body.append(tip);

  // The native titles work without JS. Use the translated accessible names on touch, hover and focus.
  let highlighted;
  function hide() {
    tip.hidden = true;
    highlighted?.classList.remove("is-active");
    highlighted = null;
  }
  function show(day, anchor = day) {
    highlighted?.classList.remove("is-active");
    highlighted = bars[month.indexOf(day)];
    highlighted?.classList.add("is-active");
    const rect = anchor.getBoundingClientRect();
    tip.textContent = day.getAttribute("aria-label");
    tip.hidden = false;
    const left = rect.left + (rect.width - tip.offsetWidth) / 2;
    const top = rect.top - tip.offsetHeight - 8;
    tip.style.left = Math.max(6, Math.min(left, innerWidth - tip.offsetWidth - 6)) + "px";
    tip.style.top = (top > 6 ? top : rect.bottom + 8) + "px";
  }

  // Let the whole column respond, including the space above short bars.
  function inspectBar(event) {
    const rect = chart.getBoundingClientRect();
    const index = Math.floor((event.clientX - rect.left) / rect.width * bars.length);
    if (bars[index] && bars[index] !== highlighted) show(month[index], bars[index]);
  }
  chart.addEventListener("pointermove", inspectBar);
  chart.addEventListener("click", inspectBar);
  chart.addEventListener("pointerleave", event => {
    if (event.pointerType !== "touch") hide();
  });

  // One tab stop, with left/right for dates and up/down for weeks.
  let active = days.at(-1);
  const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
  days.forEach((day, index) => {
    day.removeAttribute("title");
    day.tabIndex = day === active ? 0 : -1;
    day.addEventListener("focus", () => {
      active.tabIndex = -1;
      active = day;
      day.tabIndex = 0;
      show(day);
    });
    day.addEventListener("pointerenter", () => show(day));
    day.addEventListener("pointerleave", event => {
      if (event.pointerType !== "touch") hide();
    });
    day.addEventListener("click", () => show(day));
    day.addEventListener("blur", hide);
    day.addEventListener("keydown", event => {
      if (!Object.hasOwn(offsets, event.key)) return;
      event.preventDefault();
      days[index + offsets[event.key]]?.focus();
    });
  });

  document.addEventListener("keydown", event => { if (event.key === "Escape") hide(); });
  document.addEventListener("pointerdown", event => {
    if (!calendar.contains(event.target)) hide();
  });
  window.addEventListener("scroll", hide, { passive: true });
  window.addEventListener("resize", hide);
})();
