const firstDay = "2026-11-11";
const dayMs = 86_400_000;
const monthDays = 30;

export function pacificToday(now = new Date()) {
  return now.toLocaleDateString("sv-SE", { timeZone: "America/Los_Angeles" });
}

// Read the signed-out profile so the counts correspond to what a visitor sees.
// Each date cell has a tooltip containing the exact count, independent of intensity.
export function parseCalendar(html, year) {
  const cells = /<td\b[^>]*\bdata-date="(\d{4}-\d\d-\d\d)"[^>]*>\s*<\/td>\s*<tool-tip\b[^>]*>\s*(No|[\d,]+) contributions? on /gi;
  const days = new Map();
  for (const [, date, value] of html.matchAll(cells)) {
    if (!date.startsWith(year + "-")) continue;
    const count = value.toLowerCase() === "no" ? 0 : Number(value.replaceAll(",", ""));
    if (days.has(date) || !Number.isSafeInteger(count)) throw new Error("Invalid GitHub day " + date);
    days.set(date, count);
  }
  if (!days.size) throw new Error("No contribution data for " + year);
  return days;
}

async function fetchCalendar(year) {
  const url = `https://github.com/users/jonxsong/contributions?from=${year}-01-01&to=${year}-12-31`;
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "Accept-Language": "en-US", Accept: "text/html", "User-Agent": "jonxsong/portfolio-build" },
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error("GitHub calendar HTTP " + response.status);
      return parseCalendar(await response.text(), year);
    } catch (error) {
      if (attempt >= 3) throw error;
      await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
    }
  }
}

// Treat date keys as calendar dates. UTC arithmetic avoids DST shifts in the grid.
export async function getActivity(today = pacificToday(), load = fetchCalendar) {
  const end = Date.parse(today);
  const days = [];
  let year, calendar;
  for (let stamp = Date.parse(firstDay); stamp <= end; stamp += dayMs) {
    const date = new Date(stamp);
    if (year !== date.getUTCFullYear()) {
      year = date.getUTCFullYear();
      calendar = await load(year);
    }
    const key = date.toISOString().slice(0, 10);
    const count = calendar.get(key);
    if (!Number.isSafeInteger(count) || count < 0) throw new Error("Missing or invalid GitHub count for " + key);
    days.push({ date: key, count });
  }
  if (days.length < 35) throw new Error("Expected at least five weeks of GitHub activity");
  const sum = rows => rows.reduce((total, day) => total + day.count, 0);
  return { days: days.slice(-35), recent: sum(days.slice(-monthDays)), total: sum(days) };
}

const utc = { timeZone: "UTC" };
const shortDay = new Intl.DateTimeFormat("en-US", { ...utc, weekday: "short" });
const shortMonth = new Intl.DateTimeFormat("en-US", { ...utc, month: "short" });
const number = n => n.toLocaleString("en-US");

const level = count => count === 0 ? 0 : count < 4 ? 1 : count < 10 ? 2 : count < 20 ? 3 : 4;

export function renderActivity({ days, recent, total }) {
  const recentDays = days.slice(-monthDays);
  const peak = Math.max(1, ...recentDays.map(day => day.count));
  const bars = recentDays.map(({ count }) => {
    const height = Math.round(10000 * count / peak) / 100;
    return `<i data-level="${level(count)}" style="height:${height}%"></i>`;
  });
  const weekdays = days.slice(0, 7).map(({ date }) => {
    const day = new Date(date);
    return `<span class="activity-weekday" data-zh="${"日一二三四五六"[day.getUTCDay()]}">${shortDay.format(day)}</span>`;
  });
  const cells = days.map(({ date, count }, i) => {
    const day = new Date(date);
    const month = shortMonth.format(day);
    const monthNumber = day.getUTCMonth() + 1;
    const d = day.getUTCDate();
    const label = `${month} ${d} · ${number(count)} contribution${count === 1 ? "" : "s"}`;
    const zh = `${monthNumber}月${d}日 · ${number(count)} 次贡献`;
    const prefix = i === 0 || d === 1 ? `<small data-zh="${monthNumber}月">${month}</small>` : "";
    return `<button type="button" data-level="${level(count)}" aria-label="${label}" data-label-zh="${zh}" title="${label}">
            ${prefix}<time datetime="${date}">${d}</time>
          </button>`;
  });
  return {
    activityTotal: number(total),
    activityMonth: number(recent),
    activityBars: bars.join(""),
    activityCalendar: [...weekdays, ...cells].join("\n          "),
  };
}
