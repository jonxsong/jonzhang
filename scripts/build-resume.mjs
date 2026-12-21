import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { getActivity, renderActivity } from "./github-activity.mjs";
import { places } from "./travel.mjs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

// Read the published pages so résumé edits, project links, and contribution updates
// appear in both layouts on the same deploy.
const pageHome = read("../dist/portfolio/index.html");
const experience = read("../dist/experience/index.html");
const projects = read("../dist/projects/index.html");
const upstream = read("../dist/upstream/index.html");
const contact = read("../dist/contact/index.html");

function extract(html, pattern, name) {
  const match = html.match(pattern);
  if (!match) throw new Error("Résumé build could not find " + name + ".");
  return match[1].trim();
}

function entries(html, pattern, name) {
  const matches = [...html.matchAll(pattern)];
  if (!matches.length) throw new Error("Résumé build found no " + name + ".");
  return matches;
}

// Share the page view's title, social cards and Person data with the homepage.
const profileMeta = extract(pageHome, /(<meta name="description"[\s\S]*?<script type="application\/ld\+json">[\s\S]*?<\/script>)/, "profile metadata")
  .replace('property="og:url" content="https://jonzhang.dev/portfolio/"', 'property="og:url" content="https://jonzhang.dev/"');

const headerTools = extract(pageHome, /(<div class="header-tools">[\s\S]*?)\s*<\/header>/, "header controls")
  .replace('href="/" aria-label="Switch to scroll view"', 'href="/portfolio/" data-resume-return aria-label="Switch to page view"')
  .replace('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h6"/>', '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18m-7 0v11"/>')
  .replace("Switch to the scrollable résumé.", "Switch to page view.");
if (!headerTools.includes("data-resume-return")) throw new Error("Résumé build could not set up the return link.");

const introHeading = extract(pageHome, /<div class="home-intro-copy">([\s\S]*?)<div class="home-bio">/, "intro heading");
const introBio = extract(pageHome, /(<div class="home-bio">[\s\S]*?<\/div>)/, "intro biography");
// Frame the same ink layers around the head and shoulders in the narrow column.
const portrait = extract(pageHome, /(<svg class="home-portrait"[\s\S]*?<\/svg>)/, "ink portrait")
  .replace('viewBox="0 0 1086 1448"', 'viewBox="192 18 720 744"');

function resumeEntry({ id, kind, logo, title, subtitle, meta = "", description, body }) {
  return `<details class="resume-entry resume-${kind}" id="${id}">
    <summary>
      ${logo}
      <h3>${title}</h3>
      <span class="resume-subtitle">${subtitle}</span>
      ${meta}
      <span class="resume-description">${description}</span>
    </summary>
    <div class="resume-details">${body}</div>
  </details>`;
}

const career = entries(experience, /<article class="career-entry reveal" id="([^"]+)">([\s\S]*?)<\/article>/g, "experience entries")
  .map(([, id, html]) => {
    const meta = extract(html, /<div class="career-meta">([\s\S]*?)<\/div>/, id + " dates and location");
    const highlights = extract(html, /(<ul class="career-highlights">[\s\S]*?<\/ul>)/, id + " highlights");
    const impact = extract(html, /(<p class="career-impact">[\s\S]*?<\/p>)/, id + " impact");
    return resumeEntry({
      id,
      kind: "job",
      logo: extract(html, /(<span class="career-logo">[\s\S]*?<\/span>)/, id + " logo"),
      title: extract(html, /<h2>([\s\S]*?)<\/h2>/, id + " company"),
      subtitle: extract(html, /<\/h2><p>([\s\S]*?)<\/p>/, id + " role"),
      meta: `<span class="career-meta">${meta}</span>`,
      description: extract(html, /<p class="career-summary">([\s\S]*?)<\/p>/, id + " summary"),
      body: highlights + "\n" + impact,
    });
  }).join("\n");

const education = extract(experience, /<div class="education-list">([\s\S]*?)<\/section>/, "education")
  .replace(/<\/div>\s*$/, "");

// Keep the featured projects in sync with the three initially visible page-view cards.
const projectById = new Map(entries(projects, /<details class="project-entry[^"]*" id="([^"]+)">([\s\S]*?)<\/details>/g, "projects")
  .map(([, id, html]) => [id, html]));
const projectEntries = entries(pageHome, /<a class="project-index-card" href="\/projects\/#([^"]+)"/g, "featured projects")
  .slice(0, 3)
  .map(([, id]) => {
    const html = projectById.get(id);
    if (!html) throw new Error("Missing featured project " + id);
    const highlights = extract(html, /(<ul class="project-highlights">[\s\S]*?<\/ul>)/, id + " highlights");
    const facts = extract(html, /<div class="project-spec">\s*(<dl>[\s\S]*?<\/dl>)/, id + " specifications");
    const actions = extract(html, /<div class="project-detail-actions">([\s\S]*?)<\/div>/, id + " links")
      .replace(/class="button button-(?:primary|ghost)"/g, 'class="text-link"');
    return resumeEntry({
      id,
      kind: "project",
      logo: extract(html, /(<img class="project-logo"[^>]+>)/, id + " logo"),
      title: extract(html, /class="project-name"><img [^>]+>([^<]+)<\/strong>/, id + " name"),
      subtitle: extract(html, /class="project-meta"><span>([^<]+)<\/span>/, id + " type"),
      description: extract(html, /class="project-description">([\s\S]*?)<\/span>/, id + " description"),
      body: `${highlights}
        <div class="project-spec">${facts}</div>
        <div class="resume-project-links">${actions}</div>`,
    });
  }).join("\n");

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
  ["Daily Drivers", "#B49AFF", ["Codex", "Claude", "Cursor"]],
];
const sharedMarks = { "React Native": "react", Claude: "claude-agent-sdk" };
const techStack = stackGroups.map(([category, accent, tools]) => {
  const badges = tools.map(name => {
    const icon = sharedMarks[name] ?? name.toLowerCase().replaceAll(".", "").replaceAll(" ", "-");
    return `<li><svg aria-hidden="true" width="16" height="16"><use href="/resume/tech-stack.svg#${icon}"/></svg>${name}</li>`;
  });
  return `<div class="stack-row" style="--stack-accent: ${accent}">
          <h3>${category}</h3>
          <ul role="list">${badges.join("\n            ")}</ul>
        </div>`;
}).join("\n        ");

const mergedCount = extract(upstream, /id="merged-prs-title">[^<]*<\/h2>\s*<span>([^<]+)<\/span>/, "merged pull request count");
const mergedList = extract(upstream, /<ul class="contribution-list" id="merged-pr-list"[^>]*>([\s\S]*?)<\/ul>/, "merged pull requests");
const contributions = entries(mergedList, /(<li class="contribution">[\s\S]*?<\/li>)/g, "merged pull requests")
  .slice(0, 3)
  .map(([, row]) => row)
  .join("\n");

const directory = extract(contact, /<section class="contact-directory[^"]*"[^>]*>([\s\S]*?)<\/section>/, "contact directory");
const email = extract(directory, /href="mailto:([^"]+)"/, "email address");
const contactIcon = (html) => extract(html, /(<span class="contact-icon"[\s\S]*?<\/span>)/, "contact icon");
const emailIcon = contactIcon(extract(directory, /href="mailto:[^"]+">([\s\S]*?)<\/a>/, "email link"));
// In scroll view, put the résumé first and X last, preserving directory order in between.
const contactRank = ({ label }) => label === "Résumé" ? -1 : label === "X" ? 1 : 0;
const contactLinks = entries(directory, /<a\b([^>]*)>([\s\S]*?)<\/a>/g, "contact links")
  .filter(([, attributes]) => !attributes.includes('href="mailto:'))
  .map(([, attributes, html]) => {
    const label = extract(html, /<strong>([\s\S]*?)<\/strong>/, "contact label");
    return { label, link: "<a" + attributes + ">" + contactIcon(html) + "<span>" + label + "</span></a>" };
  })
  .sort((a, b) => contactRank(a) - contactRank(b))
  .map(({ link }) => link)
  .join("\n");

// Render individual map links so a destination still opens without JavaScript.
const placePins = places.map(([name, zh, lat, lon, scene]) => {
  const mapUrl = `https://www.openstreetmap.org/?mlat=${lat}&amp;mlon=${lon}#map=8/${lat}/${lon}`;
  const left = (50 + lon * 100 / 364).toFixed(4);
  const offset = ((7.5 - lat) * 100 / 364).toFixed(4);
  return `<a class="travel-pin" aria-label="${name}" data-label-zh="${zh}" data-scene="${scene}"
    data-lat="${lat}" data-lon="${lon}" href="${mapUrl}" target="_blank" rel="noreferrer"
    style="left:${left}%;top:calc(50% + ${offset}cqw)"></a>`;
}).join("\n");

const sections = {
  ...renderActivity(await getActivity()),
  profileMeta,
  placePins,
  countryCount: new Set(places.map(([, , , , , country]) => country)).size,
  title: extract(pageHome, /<title>([^<]+)<\/title>/, "homepage title"),
  titleZh: extract(pageHome, /data-page-title-zh="([^"]+)"/, "Chinese homepage title"),
  headerTools,
  introHeading,
  portrait,
  introBio,
  experience: career,
  education,
  projects: projectEntries,
  techStack,
  contributions,
  mergedCount,
  emailIcon,
  email,
  meetingUrl: extract(read("../dist/llms.txt"), /\[Book a meeting\]\((https:\/\/[^)\s]+)\)/, "meeting link"),
  contactLinks,
};

const html = read("./resume.html").replace(/\{\{(\w+)\}\}/g, (_, name) => {
  if (!(name in sections)) throw new Error("Unknown résumé template field " + name + ".");
  return sections[name];
});

// Serve the same static document at the root and at existing /resume/ bookmarks.
const output = new URL("../dist/", import.meta.url);
mkdirSync(new URL("resume/", output), { recursive: true });
writeFileSync(new URL("index.html", output), html);
writeFileSync(new URL("resume/index.html", output), html);
