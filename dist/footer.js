(() => {
  // Jon's pen strokes, in writing order. Each segment has its own timing in ms.
  const strokes = [
    [0, 135, 3.1, "M411 1114 C403 1090 370 1003 379 984"],
    [135, 165, 3.9, "M379 984 C391 995 414 1109 419 1154 Q424 1190 423 1208"],
    [300, 140, 3.4, "M423 1208 C412 1198 401 1145 410 1115"],
    [440, 290, 3.9, "M410 1115 Q414 1102 417 1116 Q419 1118 421 1107 C421 1117 424 1112 426 1104 Q428 1114 430 1107"],
    [730, 130, 3.3, "M430 1107 Q431 1050 426 1008"],
    [860, 120, 4.1, "M426 1008 C429 1056 436 1110 444 1114"],
    [980, 380, 3.8, "M444 1114 Q448 1113 450 1097 Q455 1099 456 1108 Q457 1094 462 1101 C469 1115 470 1091 474 1097 Q478 1100 479 1111 Q481 1103 484 1108 L488 1113"],
    [1820, 135, 3.5, "M490 1020 C495 1014 526 991 531 996 C537 1001 520 1057 523 1078"],
    [1955, 140, 4, "M523 1078 C524 1090 539 1093 542 1118 Q547 1153 543 1205"],
    [2095, 160, 3.3, "M543 1205 C528 1168 524 1092 542 999"],
    [2255, 150, 4.2, "M542 999 C542 1035 553 1070 556 1102"],
    [2405, 380, 3.7, "M556 1102 Q558 1089 562 1101 Q565 1091 570 1099 Q578 1106 573 1090 Q580 1102 582 1097 Q585 1096 589 1102 C588 1078 601 1097 612 1099"],
    [2785, 210, 4, "M612 1099 C618 1101 626 1174 617 1174 C607 1172 605 1141 620 1122"],
    [2995, 105, 3.2, "M620 1122 C633 1103 661 1088 679 1085"],
    [3570, 190, 3.2, "M388 1069 C440 1063 474 1078 559 1069 S645 1055 669 1052"],
  ];

  const signature = document.createElement("button");
  signature.className = "footer-signature";
  signature.type = "button";
  signature.setAttribute("aria-label", "Click to sign — replay Jon Zhang’s signature");
  signature.dataset.labelZh = "点击签名，重播张凯淞的签名";
  signature.innerHTML = `<svg viewBox="369 974 321 245" fill="none" stroke="currentColor"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    ${strokes.map(([, , weight, d]) => `<path pathLength="1" stroke-width="${weight}" d="${d}"/>`).join("")}
  </svg>
  <span class="signature-hint" data-zh="点击签名">click to sign</span>`;

  const lines = Array.from(signature.querySelectorAll("path"));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let animations = [];
  function sign() {
    animations.forEach(animation => animation.cancel());
    animations = lines.map((path, i) => {
      const [delay, duration] = strokes[i];
      return path.animate([
        { strokeDasharray: "1.02 1.02", strokeDashoffset: 1.02 },
        { strokeDasharray: "1.02 1.02", strokeDashoffset: 0 }
      ], { delay, duration, fill: "backwards", easing: "ease-in-out" });
    });
  }

  const strip = document.createElement("div");
  strip.className = "footer-signoff";
  strip.innerHTML = `
    <div class="footer-details">
      <div class="footer-location">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5.3-8 12-8 12S4 15.3 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/></svg>
        <span data-zh="加州圣何塞">San Jose, CA</span>
        <time></time>
      </div>
      <div class="footer-visits" hidden>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c-5.3 5-5.3 14 0 19 5.3-5 5.3-14 0-19Z"/></svg>
        <span></span>
      </div>
    </div>`;
  strip.prepend(signature);
  const footer = document.querySelector(".resume-footer, .site-footer");
  if (footer.classList.contains("resume-footer")) footer.querySelector("strong").replaceWith(strip);
  else footer.prepend(strip);

  if ("IntersectionObserver" in window && !reduced.matches) {
    signature.classList.add("waiting");
    const observer = new IntersectionObserver(entries => {
      if (entries[0].intersectionRatio < 0.65) return;
      observer.disconnect();
      signature.classList.remove("waiting");
      if (!reduced.matches) sign();
    }, { threshold: 0.65 });
    observer.observe(signature);
    signature.addEventListener("click", () => {
      observer.disconnect();
      signature.classList.remove("waiting");
    }, { once: true });
  }
  signature.addEventListener("click", sign);
  reduced.addEventListener("change", () => {
    if (reduced.matches) {
      signature.classList.remove("waiting");
      animations.forEach(animation => animation.cancel());
    }
  });

  // The clock always follows San Jose, even when the visitor changes the sky.
  const clock = strip.querySelector("time");
  const timeFormat = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit", hour12: true, timeZoneName: "short",
  });
  let timer;
  function updateClock() {
    clearTimeout(timer);
    if (document.hidden) return;
    const now = new Date();
    clock.dateTime = now.toISOString();
    clock.textContent = timeFormat.format(now).replace(/\s+(?=[AP]M)/, "");
    timer = setTimeout(updateClock, 60000 - now.getTime() % 60000);
  }
  updateClock();
  document.addEventListener("visibilitychange", updateClock);

  // A visit spans page changes and reloads. The timestamp isn't sent to the server.
  const endpoint = "https://jonzhang-visits.perkyaisle4.chatgpt.site/visits";
  const visits = strip.querySelector(".footer-visits");
  const visitKey = "jon-portfolio-visit";
  const visitWindow = 30 * 60 * 1000;
  let lastVisit;

  function showVisits() {
    if (!lastVisit) return;
    const { total, country } = lastVisit;
    const zh = document.documentElement.lang.startsWith("zh");
    const locale = zh ? "zh-CN" : "en-US";
    let area = "";
    if (country && /^[A-Z]{2}$/.test(country)) {
      area = new Intl.DisplayNames([locale], { type: "region" }).of(country);
    }
    const article = !zh && ["AE", "GB", "NL", "PH", "US"].includes(country) ? "the " : "";
    const label = zh ? " 次访问" : total === 1 ? " visit" : " visits";
    const detail = area ? (zh ? " · 上次访问来自 " : " · last from ") + article + area : "";
    visits.querySelector("span").textContent = total.toLocaleString(locale) + label + detail;
    visits.hidden = false;
  }

  async function loadVisits() {
    if (location.origin !== "https://jonzhang.dev") return;
    let record = false;
    try {
      const last = Number(localStorage.getItem(visitKey)) || 0;
      record = Date.now() - last >= visitWindow && navigator.doNotTrack !== "1" &&
        !navigator.globalPrivacyControl && !navigator.webdriver;
    } catch { /* Without browser storage, only read the current count. */ }
    try {
      const response = await fetch(endpoint, {
        method: record ? "POST" : "GET", credentials: "omit", referrerPolicy: "no-referrer",
        cache: "no-store", signal: AbortSignal.timeout(6000),
      });
      if (!response.ok) return;
      const data = await response.json();
      if (!Number.isSafeInteger(data.total) || data.total < 0) return;
      lastVisit = data;
      showVisits();
      if (record) localStorage.setItem(visitKey, String(Date.now()));
    } catch { /* The clock and signature stay available if the counter is offline. */ }
  }
  new MutationObserver(() => {
    updateClock();
    showVisits();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  if (document.visibilityState === "visible") loadVisits();
  else document.addEventListener("visibilitychange", loadVisits, { once: true });
})();
