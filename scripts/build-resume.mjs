import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { getActivity, renderActivity } from "./github-activity.mjs";
import { ridges } from "./pacific-ridges.mjs";
import { places } from "./travel.mjs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

const layout = read("./layout.html");
const content = name => read(`./content/${name}.html`).trim();

function render(template, fields) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(fields, key)) throw new Error("Missing template field " + key);
    return fields[key];
  });
}

const sections = {
  top: "Home", experience: "Experience", education: "Education", projects: "Projects",
  "tech-stack": "Stack", upstream: "Upstream", travel: "Atlas", contact: "Contact",
};

const icons = {
  top: '<path d="m3 10 9-7 9 7v10H3zM9 20v-6h6v6"/>',
  experience: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12q9 4 18 0M12 13v3"/>',
  education: '<path d="m2 9 10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v7"/>',
  projects: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  "tech-stack": '<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
  upstream: '<circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M6 7.5v9M18 16.5V9a4 4 0 0 0-4-4h-3m3-3-3 3 3 3"/>',
  travel: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 12h18"/>',
  contact: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
};

function sectionLink(slug, id) {
  if (!slug) return "#" + id;
  if (slug === id) return "#top";
  if (id === "top") return "/";
  return ["projects", "upstream"].includes(id) ? `/${id}/` : "/#" + id;
}

function writePage({ slug = "", title, titleZh, description, socialDescription = description, body }) {
  const navigation = Object.entries(sections).map(([id, label]) => {
    const current = id === slug ? ' aria-current="page"' : "";
    const icon = `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">${icons[id]}</svg>`;
    return `<a href="${sectionLink(slug, id)}"${current}>${icon}${label}</a>`;
  }).join("\n          ");
  const path = slug ? slug + "/" : "";
  const html = render(layout, {
    title, titleZh, description, socialDescription, path, navigation, ridges,
    homeHref: sectionLink(slug, "top"),
    monogramLabel: slug ? "Jon Zhang — return to homepage" : "Jon Zhang — back to top",
    monogramLabelZh: slug ? "张凯淞 — 返回首页" : "张凯淞 — 返回顶部",
    content: body,
    person: slug ? "" : content("person"),
    homeScripts: slug ? "" : '<script src="/resume/activity.js?v=2"></script>\n    <script src="/resume/travel.js?v=2"></script>',
  });
  // Preserve the original résumé URL as an alias with the homepage canonical URL.
  for (const folder of slug ? [path] : ["", "resume/"]) {
    const directory = new URL("../dist/" + folder, import.meta.url);
    mkdirSync(directory, { recursive: true });
    writeFileSync(new URL("index.html", directory), html);
  }
}

const projects = content("projects").match(/<details\b[^>]*>[\s\S]*?<\/details>/g);
const groups = [
  { id: "merged-prs", list: "merged-pr-list", label: "Merged Pull Requests" },
  { id: "open-prs", list: "open-pr-list", label: "Open Pull Requests" },
  { id: "issues-found", list: "issues-found-list", label: "Issues Found" },
];
const upstream = content("upstream");
const rowsByList = new Map(
  [...upstream.matchAll(/<ul class="contribution-list" id="([^"]+)" role="list">([\s\S]*?)<\/ul>/g)]
    .map(([, id, html]) => [id, html.match(/<li class="contribution">[\s\S]*?<\/li>/g)])
);

function contributionGroup({ id, list, label }, preview = false) {
  const rows = rowsByList.get(list);
  if (!rows?.length) throw new Error("Missing contributions in " + list);
  const repos = new Set(rows.map(row => row.match(/https:\/\/github\.com\/([^/]+\/[^/]+)\//)[1])).size;
  const issues = id === "issues-found";
  const summary = `${rows.length} ${issues ? "issues" : "pull requests"} in ${repos} repositories`;
  const summaryZh = `${repos} 个仓库中的 ${rows.length} 个${issues ? "问题" : "拉取请求"}`;
  const heading = preview ? "h3" : "h2";
  const visible = preview ? rows.slice(0, 3) : rows;
  const group = `<div class="resume-subheading contribution-heading">
          <${heading} id="${id}-title">${label}</${heading}>
          <span data-zh="${summaryZh}">${summary}</span>
        </div>
        <ul class="contribution-list" id="${list}" role="list">
          ${visible.join("\n          ")}
        </ul>`;
  if (preview) return group;
  // With JavaScript disabled every contribution remains readable.
  return `<section class="contribution-section" id="${id}" aria-labelledby="${id}-title">
        ${group}
        <button class="text-link contribution-toggle" type="button" aria-controls="${list}" aria-expanded="false" hidden>
          <span data-collapsed-label>View more</span><span data-expanded-label hidden>Show fewer</span>
          <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 4 4 4-4" /></svg>
        </button>
      </section>`;
}

function collection(slug, body) {
  return `<article class="collection">
        <header class="collection-heading">
          <h1>${sections[slug]}</h1>
        </header>
        ${body}
        <div class="collection-return">
          <a class="text-link" data-return href="/#${slug}"><span aria-hidden="true">←</span> Back to portfolio</a>
        </div>
      </article>`;
}

writePage({
  slug: "projects",
  title: "Projects — Jon Zhang",
  titleZh: "项目 — 张凯淞",
  description: "Selected projects by Jon Zhang across GenAI, data systems, mobile products, recommendation systems, and developer infrastructure.",
  body: collection("projects", projects.join("\n")),
});
writePage({
  slug: "upstream",
  title: "Upstream — Jon Zhang",
  titleZh: "上游贡献 — 张凯淞",
  description: "Jon Zhang’s open source pull requests and issue reports, with notes on what changed and what was found.",
  body: collection("upstream", groups.map(group => contributionGroup(group)).join("\n")),
});

// Match the profile README's icon groups. Labels stay selectable and the
// local SVG symbols follow the time of day selected on the portfolio.
const stackGroups = [
  ["Languages", "#679DFF", ["Python", "TypeScript", "SQL", "Go", "Rust"]],
  ["AI &amp; Agents", "#2DD4BF", ["OpenAI Agents SDK", "Claude Agent SDK", "LangGraph", "MCP", "vLLM"]],
  ["Frontend", "#54C7F2", ["React", "Next.js", "React Native", "Electron"]],
  ["Backbone", "#5FD1A1", ["FastAPI", "Gin", "Node.js", "Tokio", "gRPC", "NATS"]],
  ["Data", "#FF9671", ["PostgreSQL", "Redis", "Snowflake", "Fivetran", "dbt"]],
  ["Cloud &amp; CI", "#679DFF", ["AWS", "Azure", "Cloudflare", "Docker", "GitHub Actions"]],
  ["Tests &amp; Evals", "#E5B657", ["Langfuse", "RAGAS", "pytest"]],
  ["Daily Drivers", "#B49AFF", ["Codex", "Claude", "Grok Build"]],
];
// Grok Build kept the Cursor cube when the editor was renamed.
const sharedMarks = { "React Native": "react", Claude: "claude-agent-sdk", "Grok Build": "cursor" };
const techStack = stackGroups.map(([category, accent, tools]) => {
  const badges = tools.map(name => {
    const icon = sharedMarks[name] ?? name.toLowerCase().replaceAll(".", "").replaceAll(" ", "-");
    const badge = `<svg aria-hidden="true" width="16" height="16"><use href="/resume/tech-stack.svg#${icon}"/></svg>${name}`;
    if (name === "Grok Build") {
      return `<li class="stack-note" tabindex="0" aria-describedby="grok-build-tip">${badge}
              <span class="control-tooltip" id="grok-build-tip" role="tooltip" data-zh="原名 Cursor">Formerly Cursor</span>
            </li>`;
    }
    return `<li>${badge}</li>`;
  });
  return `<div class="stack-row" style="--stack-accent: ${accent}">
          <h3>${category}</h3>
          <ul role="list">${badges.join("\n            ")}</ul>
        </div>`;
}).join("\n        ");

// Render individual map links so a destination still opens without JavaScript.
const placePins = places.map(([name, zh, lat, lon, scene]) => {
  const mapUrl = `https://www.openstreetmap.org/?mlat=${lat}&amp;mlon=${lon}#map=8/${lat}/${lon}`;
  const left = (50 + lon * 100 / 364).toFixed(4);
  const offset = ((7.5 - lat) * 100 / 364).toFixed(4);
  return `<a class="travel-pin" aria-label="${name}" data-label-zh="${zh}" data-scene="${scene}"
    data-lat="${lat}" data-lon="${lon}" href="${mapUrl}" target="_blank" rel="noreferrer"
    style="left:${left}%;top:calc(50% + ${offset}cqw)"></a>`;
}).join("\n");

writePage({
  title: "Jon Zhang — GenAI / Agentic AI Engineer",
  titleZh: "张凯淞 — 生成式 AI / 智能体 AI 工程师",
  description: "Jon Zhang is a GenAI and Agentic AI engineer building AI products, data systems, and developer infrastructure.",
  socialDescription: "I engineer AI systems that orchestrate agents and automate workflows.",
  body: render(read("./resume.html").trim(), {
    intro: content("intro"),
    experience: content("experience"),
    projects: projects.slice(0, 3).join("\n"),
    techStack,
    contributions: contributionGroup(groups[0], true),
    ...renderActivity(await getActivity()),
    placePins,
    countryCount: new Set(places.map(([, , , , , country]) => country)).size,
    contact: content("contact"),
  }),
});
