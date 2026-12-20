import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

// Read the published pages so résumé edits, project links, and contribution updates
// appear in both layouts on the same deploy.
const home = read("../dist/index.html");
const experience = read("../dist/experience/index.html");
const projects = read("../dist/projects/index.html");
const openSource = read("../dist/opensource/index.html");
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

const headerTools = extract(home, /(<div class="header-tools">[\s\S]*?)\s*<\/header>/, "header controls")
  .replace('href="/resume/" aria-label="Switch to scroll view"', 'href="/" data-resume-return aria-label="Switch to classic view"')
  .replace('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h6"/>', '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18m-7 0v11"/>')
  .replace("Switch to the scrollable résumé.", "Switch to the original portfolio.");
if (!headerTools.includes("data-resume-return")) throw new Error("Résumé build could not set up the return link.");

const introHeading = extract(home, /<div class="home-intro-copy">([\s\S]*?)<div class="home-bio">/, "intro heading");
const introBio = extract(home, /(<div class="home-bio">[\s\S]*?<\/div>)/, "intro biography");
const portrait = extract(home, /(<svg class="home-portrait"[\s\S]*?<\/svg>)/, "ink portrait");

const career = entries(experience, /<article class="career-entry reveal" id="([^"]+)">([\s\S]*?)<\/article>/g, "experience entries")
  .map(([, id, html]) => {
    const company = extract(html, /<h2>([\s\S]*?)<\/h2>/, id + " company");
    const role = extract(html, /<\/h2><p>([\s\S]*?)<\/p>/, id + " role");
    const logo = extract(html, /(<span class="career-logo">[\s\S]*?<\/span>)/, id + " logo");
    const meta = extract(html, /(<div class="career-meta">[\s\S]*?<\/div>)/, id + " dates and location");
    const summary = extract(html, /(<p class="career-summary">[\s\S]*?<\/p>)/, id + " summary");
    const highlights = extract(html, /(<ul class="career-highlights">[\s\S]*?<\/ul>)/, id + " highlights");
    const impact = extract(html, /(<p class="career-impact">[\s\S]*?<\/p>)/, id + " impact");
    return '<article class="resume-entry resume-job" id="' + id + '">\n' +
      '<header class="resume-item-header"><div class="resume-employer">' + logo + '<div><h3>' + company +
      '</h3><p class="resume-role">' + role + '</p></div></div>' + meta + '</header>\n' +
      summary + '\n' + highlights + '\n' + impact + '\n</article>';
  }).join("\n");

const education = extract(experience, /<div class="education-list">([\s\S]*?)<\/section>/, "education")
  .replace(/<\/div>\s*$/, "");

const projectEntries = entries(projects, /<details class="project-entry[^"]*" id="([^"]+)">([\s\S]*?)<\/details>/g, "projects")
  .map(([, id, html]) => {
    const name = extract(html, /class="project-name">([^<]+)<\/strong>/, id + " name");
    const description = extract(html, /class="project-description">([\s\S]*?)<\/span>/, id + " description");
    const type = extract(html, /class="project-meta"><span>([^<]+)<\/span>/, id + " type");
    const actions = extract(html, /<div class="project-detail-actions">([\s\S]*?)<\/div>/, id + " links")
      .replace(/class="button button-(?:primary|ghost)"/g, 'class="text-link"');
    return '<article class="resume-entry resume-project">\n' +
      '<h3><a href="/projects/#' + id + '">' + name + '</a></h3>\n' +
      '<p class="resume-project-type">' + type + '</p>\n' +
      '<p>' + description + '</p>\n' +
      '<div class="resume-project-links">' + actions + '</div>\n</article>';
  }).join("\n");

const mergedList = extract(openSource, /<ul class="contribution-list" id="merged-pr-list"[^>]*>([\s\S]*?)<\/ul>/, "merged pull requests");
const contributions = entries(mergedList, /(<li class="contribution">[\s\S]*?<\/li>)/g, "merged pull requests")
  .slice(0, 3)
  .map(([, row]) => row)
  .join("\n");

const directory = extract(contact, /<section class="contact-directory[^"]*"[^>]*>([\s\S]*?)<\/section>/, "contact directory");
const email = extract(directory, /href="mailto:([^"]+)"/, "email address");
const contactLinks = entries(directory, /<a\b([^>]*)>([\s\S]*?)<\/a>/g, "contact links")
  .filter(([, attributes]) => !attributes.includes('href="mailto:'))
  .map(([, attributes, html]) => {
    const icon = extract(html, /(<span class="contact-icon"[\s\S]*?<\/span>)/, "contact icon");
    const label = extract(html, /<strong>([\s\S]*?)<\/strong>/, "contact label");
    return "<a" + attributes + ">" + icon + "<span>" + label + "</span></a>";
  }).join("\n");

const sections = {
  headerTools,
  introHeading,
  portrait,
  introBio,
  experience: career,
  education,
  projects: projectEntries,
  contributions,
  email: '<a class="text-link resume-email" href="mailto:' + email + '">' + email + '</a>',
  meetingUrl: extract(read("../dist/llms.txt"), /\[Book a meeting\]\((https:\/\/[^)\s]+)\)/, "meeting link"),
  contactLinks,
};

const html = read("./resume.html").replace(/\{\{(\w+)\}\}/g, (_, name) => {
  if (!(name in sections)) throw new Error("Unknown résumé template field " + name + ".");
  return sections[name];
});

const output = new URL("../dist/resume/", import.meta.url);
mkdirSync(output, { recursive: true });
writeFileSync(new URL("index.html", output), html);
