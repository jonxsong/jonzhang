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
