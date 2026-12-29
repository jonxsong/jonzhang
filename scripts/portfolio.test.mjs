import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

// Run after build-resume.mjs. Check the actual pages served by GitHub Pages.
const read = path => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r?\n[ \t]*/g, "\n");
const home = read("../dist/index.html");
const projects = read("../dist/projects/index.html");
const upstream = read("../dist/upstream/index.html");

test("every page uses the scrollable layout and has unique anchors", () => {
  assert.equal(read("../dist/resume/index.html"), home);
  for (const html of [home, projects, upstream]) {
    assert.match(html, /<body class="resume-page"/);
    assert.match(html, /href="\/resume\/styles\.css/);
    assert.doesNotMatch(html, /layout-switch|data-resume-return|\{\{\w+\}\}/);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, "duplicate HTML id");
  }
});

test("every page has the same decorative Pacific sky and seven layered ridges", () => {
  const landscape = html => html.match(/<div class="sky" aria-hidden="true">([\s\S]*?)<\/div>/)?.[1];
  const sky = landscape(home);
  for (const name of ["sky-sun", "sky-moon", "cirrus", "cloud-bank"]) {
    assert.ok(sky.includes('class="' + name + '"'));
  }
  assert.match(sky, /class="stars"/);
  assert.match(sky, /class="pacific-mist"/);
  assert.equal(sky.match(/<path style="--depth:/g)?.length, 7);
  assert.doesNotMatch(sky, /NaN|Infinity|contour-/);
  assert.equal(landscape(projects), sky);
  assert.equal(landscape(upstream), sky);
});

test("the sky slider runs from sunrise through midnight on every page", () => {
  for (const html of [home, projects, upstream]) {
    assert.match(html, /id="time-slider" type="range" min="6" max="24" step="1"/);
  }
});

test("Jade Lake controls follow the time control on every page", () => {
  for (const html of [home, projects, upstream]) {
    assert.match(html, /<script defer src="\/jade\.js[^"]*"><\/script>/);
    assert.ok(html.includes('<div class="jade-lake" aria-hidden="true"></div>'));
    assert.match(html, /id="time-button"[\s\S]*?<button class="lake-toggle" type="button" aria-label="Jade Lake" data-label-zh="翡翠湖" aria-pressed="false">/);
  }
});

test("Jade Lake keeps daylight independent of the Pacific hour and only announces a change once", () => {
  const stored = new Map([["jon-sky-hour", "22"]]);
  const classes = new Set();
  const events = [];
  const sky = runInNewContext(read("../dist/sky.js") + "\nportfolioSky", {
    localStorage: { getItem: key => stored.get(key) ?? null },
    Event,
    document: {
      documentElement: { style: { setProperty() {} } },
      body: { classList: { toggle: (key, on) => on ? classes.add(key) : classes.delete(key) } },
      dispatchEvent: event => events.push(event.type)
    }
  });
  const restore = () => sky.apply(sky.readHour(), sky.readJade());
  assert.equal(restore(), true);
  stored.set("jon-landscape", "jade");
  assert.equal(restore(), false);
  assert.deepEqual([...classes], ["jade"]);
  assert.equal(sky.readHour(), 22);
  assert.equal(restore(), false);
  stored.set("jon-landscape", "pacific");
  assert.equal(restore(), true);
  assert.deepEqual([...classes], ["night"]);
  assert.deepEqual(events, ["landscapechange", "landscapechange"]);
});

test("the Pacific clock and previous overnight preferences have valid endpoints", () => {
  const theme = read("../dist/sky.js");
  const props = new Map();
  let saved = null;
  const sky = runInNewContext(theme + "\nportfolioSky", {
    localStorage: { getItem: () => saved },
    document: {
      documentElement: { style: {setProperty: (name, value) => props.set(name, value)} },
      body: { classList: {toggle() {}} }
    }
  });
  for (const [value, hour] of [["0", 24], ["4", 6], ["6", 6], ["19", 19], ["24", 24]]) {
    saved = value;
    assert.equal(sky.readHour(), hour);
  }
  const ramps = new Set();
  for (let hour = 6; hour <= 24; hour++) {
    props.clear();
    assert.equal(sky.apply(hour), hour >= 20);
    for (const key of ["--sky-top", "--cloud-light", "--activity-high", "--activity-mid"]) {
      assert.match(props.get(key), /^rgb\(\d+, \d+, \d+\)$/);
    }
    if ([6, 12, 19, 24].includes(hour)) ramps.add(props.get("--activity-high"));
  }
  assert.equal(ramps.size, 4);
});

test("the homepage pairs the workspace with the name and two-line statement", () => {
  const intro = home.match(/<section class="resume-intro"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? "";
  assert.match(intro, /class="home-workspace"/);
  assert.match(intro, /<h1 id="intro-title">Jon Zhang<span class="period">\.<\/span><\/h1>/);
  assert.doesNotMatch(intro, /\beyebrow\b|GENAI\s*·\s*AGENTIC AI ENGINEER/i);
  const replay = intro.match(/<button [^>]*class="portrait-replay"[^>]*>[\s\S]*?<\/button>/)?.[0] ?? "";
  assert.match(replay, /aria-label="Redraw Jon Zhang’s portrait"/);
  assert.match(replay, /class="home-portrait"/);
  assert.match(replay, /class="portrait-last-pass"/);
  assert.match(replay, /class="portrait-pencil"/);
  assert.ok(intro.indexOf(replay) < intro.indexOf("<h1"));
  assert.match(intro, /href="\/assets\/workspace-ink\.webp\?v=3"/);
  assert.match(home, /<script src="\/resume\/workspace\.js/);
  for (const id of ["desk-left-hand", "desk-right-hand", "desk-mouse-device", "desk-pointer", "desk-fabric"]) {
    assert.ok(intro.includes('id="' + id + '"'), id);
  }
  assert.match(intro, /workspace-bonsai\.webp/);
  assert.match(intro, /workspace-figure\.webp/);
  assert.equal((intro.match(/class="digit"/g) ?? []).length, 8);
  for (const collection of [upstream, projects]) assert.doesNotMatch(collection, /workspace\.js/);
  const thesis = intro.match(/<p class="home-thesis"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? "";
  const lines = thesis.split(/<br\s*\/?>/).map(line => line.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim());
  assert.deepEqual(lines, ["I engineer AI systems that orchestrate agents", "and automate workflows."]);
});

test("the animated shirt and trousers share the same graphite shading", () => {
  for (const part of ["desk-tint", "desk-back-weave", "desk-upper-weave", "desk-lower-weave", "desk-neck-rib"]) {
    const layer = home.match(new RegExp('<use [^>]*\\b' + part + '\\b[^>]*>'))?.[0] ?? "";
    assert.match(layer, /filter="[^"]*url\(#desk-graphite\)"/, part);
  }
});

test("the mouse reach shifts the whole seated figure and respects reduced motion", () => {
  let frame, onMotionChange;
  const motion = { matches: false, addEventListener(_, listener) { onMotionChange = listener; } };
  const element = () => ({
    style: {},
    getAttribute(key) { return this[key] ?? ""; },
    setAttribute(key, value) { this[key] = String(value); },
  });
  const parts = new Map([...home.matchAll(/id="(desk-[^"]+)"/g)].map(([, id]) => ["#" + id, element()]));
  const desk = {
    querySelector: selector => selector.startsWith("#") ? parts.get(selector) : element(),
    querySelectorAll: () => Array.from({ length: 8 }, element),
  };
  runInNewContext(read("../dist/resume/workspace.js"), {
    document: { querySelector: () => desk, addEventListener() {} },
    matchMedia: () => motion,
    IntersectionObserver: class {
      constructor(callback) { this.observe = () => callback([{ isIntersecting: true }]); }
    },
    requestAnimationFrame(callback) { frame = callback; return 1; },
    cancelAnimationFrame() { frame = undefined; },
  });

  let typing, reaching;
  for (let ms = 40; ms <= 10000; ms += 40) {
    frame(ms);
    const pose = {
      head: parts.get("#desk-head").transform, torso: parts.get("#desk-torso").d,
      sleeve: parts.get("#desk-sleeve").d, hand: parts.get("#desk-right-hand").transform,
      knee: parts.get("#desk-shin").transform, ankle: parts.get("#desk-slide").transform,
      farLeg: parts.get("#desk-far-calf").transform,
    };
    assert.doesNotMatch(Object.values(pose).join(" "), /NaN|Infinity/);
    const opacity = Number(parts.get("#desk-pointer").style.opacity);
    if (opacity === 0) typing ??= pose;
    if (opacity === 1) reaching ??= pose;
  }
  assert.ok(typing && reaching, "the animation should include keyboard and mouse poses");
  for (const key of Object.keys(typing)) assert.notEqual(typing[key], reaching[key], key);
  motion.matches = true;
  onMotionChange();
  assert.equal(frame, undefined, "reduced motion should stop animation frames");
});

test("the section navigation lists all links in order and marks only the current destination", () => {
  const labels = ["Home", "Experience", "Education", "Projects", "Stack", "Upstream", "Atlas", "Contact"];
  for (const [page, current, hrefs] of [
    [home, "Home", ["#top", "#experience", "#education", "#projects", "#tech-stack", "#upstream", "#travel", "#contact"]],
    [projects, "Projects", ["/", "/#experience", "/#education", "#top", "/#tech-stack", "/upstream/", "/#travel", "/#contact"]],
    [upstream, "Upstream", ["/", "/#experience", "/#education", "/projects/", "/#tech-stack", "#top", "/#travel", "/#contact"]],
  ]) {
    assert.doesNotMatch(page, /<details class="section-menu"|<summary[^>]*aria-controls="section-links"/);
    assert.doesNotMatch(page, /class="portrait-link"/);
    assert.equal(page.match(/class="home-portrait"/g)?.length ?? 0, page === home ? 1 : 0);
    assert.match(page, /<button class="language-toggle"[^>]+aria-label="Switch to Chinese [^"]+" data-label-zh="切换至英文 [^"]+"/);
    assert.match(page, /<button[^>]+id="time-button"[^>]*>\s*<svg class="sun-icon"[\s\S]*?<svg class="moon-icon"/);
    const nav = page.match(/<nav class="resume-navigation"[^>]*id="section-links"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
    assert.doesNotMatch(nav, /class="portrait-link"/);
    const links = [...nav.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];
    assert.deepEqual(links.map(([, , text]) => text.replace(/<[^>]*>/g, "").trim()), labels);
    assert.deepEqual(links.map(([, attrs]) => attrs.match(/href="([^"]+)"/)?.[1]), hrefs);
    const active = links.map(([, attrs]) => attrs.match(/aria-current="([^"]+)"/)?.[1]);
    const mode = current === "Home" ? "location" : "page";
    assert.deepEqual(active, labels.map(label => label === current ? mode : undefined));
  }
});

test("each collection has a link from home and a return link to its section", () => {
  assert.match(home, /data-collection href="\/upstream\/">See all open source contributions /);
  for (const [section, page] of Object.entries({ projects, upstream })) {
    assert.ok(home.includes('<section class="resume-section" id="' + section + '"'));
    const onward = home.match(/<a\b[^>]*\bdata-collection\b[^>]*>/g) ?? [];
    assert.ok(onward.some(link => link.includes('href="/' + section + '/"')));
    const back = page.match(/<a\b[^>]*\bdata-return\b[^>]*>/g) ?? [];
    assert.ok(back.some(link => link.includes('href="/#' + section + '"')));
  }
});

test("Daily Drivers identifies Grok Build and explains the rename in both languages", () => {
  const stack = home.split('id="tech-stack"')[1].split("</section>")[0];
  const drivers = stack.split("Daily Drivers</h3>")[1];
  assert.match(drivers, /Codex<\/li>[\s\S]*Claude<\/li>[\s\S]*Grok Build/);
  assert.doesNotMatch(drivers, />Cursor<\/li>/);
  const note = drivers.match(/<li [^>]*tabindex="0"[^>]*aria-describedby="([^"]+)"[^>]*>[\s\S]*?Grok Build([\s\S]*?)<\/li>/);
  assert.ok(note);
  assert.ok(note[2].includes('id="' + note[1] + '"'));
  assert.match(note[2], /role="tooltip" data-zh="原名 Cursor">Formerly Cursor</);
  const symbols = read("../dist/resume/tech-stack.svg");
  for (const [, id] of stack.matchAll(/tech-stack\.svg#([^"]+)/g)) {
    assert.ok(symbols.includes('<symbol id="' + id + '"'), "missing Stack icon " + id);
  }
});

test("all projects have expandable details and the first three also appear on home", () => {
  const cards = html => html.match(/<details class="resume-entry resume-project"[^>]*>[\s\S]*?<\/details>/g) ?? [];
  const all = cards(projects);
  assert.ok(all.length >= 9);
  assert.deepEqual(all, cards(read("./content/projects.html")));
  assert.deepEqual(cards(home), all.slice(0, 3));
  for (const card of all) {
    assert.match(card, /<summary>[\s\S]*class="project-logo"[\s\S]*class="resume-description"[\s\S]*<\/summary>/);
    assert.match(card, /class="project-about"/);
    const fields = [...card.matchAll(/<dt>([^<]+)<\/dt>/g)].map(match => match[1]);
    assert.deepEqual(fields, ["Focus", "Stack", "Data", "Systems", "Status"]);
    assert.match(card, /href="https:\/\/[^"]+"[^>]*>Visit /);
    assert.match(card, /href="https:\/\/github\.com\/[^"]+"[^>]*>View source/);
  }
});

test("each Upstream group contains its full list and has an independent toggle", () => {
  const rows = html => html.match(/<li class="contribution">[\s\S]*?<\/li>/g) ?? [];
  const groups = html => [...html.matchAll(/<ul\b[^>]*id="([^"]+-list)"[^>]*>([\s\S]*?)<\/ul>/g)]
    .map(([, id, body]) => [id, rows(body)]);
  const lists = groups(upstream);
  assert.deepEqual(lists.map(([id]) => id), ["merged-pr-list", "open-pr-list", "issues-found-list"]);
  assert.deepEqual(lists, groups(read("./content/upstream.html")));
  assert.deepEqual(rows(home), lists[0][1].slice(0, 3));
  const toggles = upstream.match(/<button\b[^>]*\bcontribution-toggle\b[^>]*>/g) ?? [];
  assert.equal(toggles.length, lists.length);
  for (const [id, items] of lists) {
    assert.ok(items.length > 3, id);
    assert.ok(toggles.some(button => button.includes('aria-controls="' + id + '"') && button.includes('aria-expanded="false"')), id);
  }
});
