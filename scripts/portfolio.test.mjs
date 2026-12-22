import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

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

test("every page has both decorative contour layers and their generated artwork", () => {
  const css = read("../dist/resume/styles.css");
  for (const side of ["west", "east"]) {
    const asset = "contour-" + side + ".svg";
    assert.ok(css.includes(asset));
    const mask = read("../dist/resume/" + asset);
    assert.match(mask, /<path [^>]*d="M/);
    assert.doesNotMatch(mask, /NaN|Infinity/);
    for (const page of [home, projects, upstream]) {
      const sky = page.match(/<div class="sky" aria-hidden="true">([\s\S]*?)<\/div>/)?.[1];
      assert.ok(sky?.includes("contour-" + side));
    }
  }
});

test("the JZ menu lists every section in order and routes between collections", () => {
  const labels = ["Home", "Experience", "Education", "Projects", "Stack", "Upstream", "Atlas", "Contact"];
  for (const [page, current, hrefs] of [
    [home, null, ["#top", "#experience", "#education", "#projects", "#tech-stack", "#upstream", "#travel", "#contact"]],
    [projects, "Projects", ["/", "/#experience", "/#education", "#top", "/#tech-stack", "/upstream/", "/#travel", "/#contact"]],
    [upstream, "Upstream", ["/", "/#experience", "/#education", "/projects/", "/#tech-stack", "#top", "/#travel", "/#contact"]],
  ]) {
    const menu = page.match(/<details class="section-menu"[^>]*>([\s\S]*?)<\/details>/)?.[1] ?? "";
    assert.match(page, /<a class="monogram" href="#top"[^>]*>JZ<span>\.<\/span><\/a>/);
    assert.match(menu, /<summary\b[^>]*>[\s\S]*>Menu<[\s\S]*>Close<[\s\S]*<\/summary>/);
    assert.doesNotMatch(menu, /class="monogram"/);
    const nav = menu.match(/<nav class="resume-navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
    const links = [...nav.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];
    assert.deepEqual(links.map(([, , text]) => text.replace(/<[^>]*>/g, "").trim()), labels);
    assert.deepEqual(links.map(([, attrs]) => attrs.match(/href="([^"]+)"/)?.[1]), hrefs);
    if (current) assert.match(links[labels.indexOf(current)][1], /aria-current="page"/);
  }
});

test("each collection has a link from home and a return link to its section", () => {
  for (const [section, page] of Object.entries({ projects, upstream })) {
    assert.ok(home.includes('<section class="resume-section" id="' + section + '"'));
    const onward = home.match(/<a\b[^>]*\bdata-collection\b[^>]*>/g) ?? [];
    assert.ok(onward.some(link => link.includes('href="/' + section + '/"')));
    const back = page.match(/<a\b[^>]*\bdata-return\b[^>]*>/g) ?? [];
    assert.ok(back.some(link => link.includes('href="/#' + section + '"')));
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
