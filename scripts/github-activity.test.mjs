import assert from "node:assert/strict";
import test from "node:test";
import { getActivity, pacificToday, parseCalendar, renderActivity } from "./github-activity.mjs";

function yearOfOnes(year) {
  const days = new Map();
  for (let date = new Date(Date.UTC(year, 0, 1)); date.getUTCFullYear() === year; date.setUTCDate(date.getUTCDate() + 1)) {
    days.set(date.toISOString().slice(0, 10), 1);
  }
  return days;
}

test("today rolls over at Pacific midnight in winter and summer", () => {
  assert.equal(pacificToday(new Date("2026-12-22T07:59Z")), "2026-12-21");
  assert.equal(pacificToday(new Date("2026-12-22T08:00Z")), "2026-12-22");
  assert.equal(pacificToday(new Date("2027-07-01T07:00Z")), "2027-07-01");
});

test("GitHub tooltip counts include zero, singular and thousands", () => {
  const cells = ["No contributions", "1 contribution", "1,003 contributions"].map((count, i) =>
    `<td id="day-${i}" data-date="2026-12-0${i + 1}" data-level="0"></td>
     <tool-tip for="day-${i}">${count} on December ${i + 1}.</tool-tip>`
  );
  assert.deepEqual([...parseCalendar(cells.join(""), 2026).values()], [0, 1, 1003]);
  assert.throws(() => parseCalendar("", 2026), /No contribution data/);
  assert.throws(() => parseCalendar(cells[0].repeat(2), 2026), /Invalid GitHub day/);
});

test("calendar shows the last 35 dates, monthly count covers 30 and total starts Nov 11", async () => {
  const counts = yearOfOnes(2026);
  counts.set("2026-11-21", 11);
  counts.set("2026-12-21", 7);
  counts.set("2026-12-22", 100);
  const activity = await getActivity("2026-12-21", () => counts);
  assert.equal(activity.days.length, 35);
  assert.equal(activity.days[0].date, "2026-11-17");
  assert.equal(activity.days.at(-1).date, "2026-12-21");
  assert.equal(activity.recent, 36);
  assert.equal(activity.total, 57);
  const { activityCalendar } = renderActivity(activity);
  assert.deepEqual([...activityCalendar.matchAll(/>([A-Z][a-z]{2})<\/span>/g)].map(match => match[1]),
    ["Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon"]);
  assert.equal(activityCalendar.match(/<time /g).length, 35);
  assert.match(activityCalendar, /Dec 21 · 7 contributions/);
  counts.delete("2026-11-11");
  await assert.rejects(getActivity("2026-12-21", () => counts), /Missing or invalid/);
});

test("the rolling month crosses January 1 and leap day", async () => {
  const jan = await getActivity("2027-01-01", yearOfOnes);
  assert.equal(jan.total, 52);
  assert.equal(jan.recent, 30);
  assert.equal(jan.days[0].date, "2026-11-28");
  const mar = await getActivity("2028-03-01", yearOfOnes);
  assert.equal(mar.days.at(-2).date, "2028-02-29");
  assert.equal(mar.recent, 30);
});

test("daily bars use the last 30 dates, their own peak and the calendar's color levels", async () => {
  const counts = yearOfOnes(2026);
  counts.set("2026-11-21", 100); // Visible in the calendar, outside the monthly window.
  counts.set("2026-11-22", 4);
  counts.set("2026-12-01", 0);
  counts.set("2026-12-06", 20);
  counts.set("2026-12-21", 10);
  const activity = await getActivity("2026-12-21", () => counts);
  const { activityBars, activityCalendar } = renderActivity(activity);
  const levels = html => Array.from(html.matchAll(/data-level="([0-4])"/g), match => match[1]);
  const heights = Array.from(activityBars.matchAll(/height:\s*([\d.]+)%/g), match => Number(match[1]));
  assert.deepEqual(levels(activityBars), levels(activityCalendar).slice(-30));
  assert.deepEqual(heights, activity.days.slice(-30).map(day => day.count * 5));
});

test("an inactive month renders 30 zero-height bars", async () => {
  const counts = yearOfOnes(2026);
  for (const date of counts.keys()) counts.set(date, 0);
  const { activityBars } = renderActivity(await getActivity("2026-12-21", () => counts));
  assert.equal(activityBars.match(/height:\s*0(?:\.0+)?%/g)?.length, 30);
});
