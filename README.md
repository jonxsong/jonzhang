<p align="center">
  <img src="docs/readme-hero.svg" alt="Jon Zhang portfolio — GenAI / Agentic AI Engineer" width="100%" />
</p>

<p align="center">
  <a href="https://jonzhang.dev"><img alt="Live portfolio" src="https://img.shields.io/badge/VIEW_LIVE_PORTFOLIO-3367FF?style=for-the-badge&logo=safari&logoColor=white" /></a>
  <a href="https://omnigaze.jonzhang.dev"><img alt="Omnigaze" src="https://img.shields.io/badge/EXPLORE_OMNIGAZE-159D8F?style=for-the-badge&logo=googleearth&logoColor=white" /></a>
  <a href="https://afterglow.jonzhang.dev/"><img alt="afterglow." src="https://img.shields.io/badge/EXPLORE_AFTERGLOW.-C8739A?style=for-the-badge&logo=icloud&logoColor=white" /></a>
  <a href="https://courtvision.jonzhang.dev"><img alt="CourtVision" src="https://img.shields.io/badge/EXPLORE_COURTVISION-0A2030?style=for-the-badge&logo=nba&logoColor=2DDEDA" /></a>
  <a href="https://orbit.jonzhang.dev"><img alt="Orbit" src="https://img.shields.io/badge/EXPLORE_ORBIT-08111F?style=for-the-badge&logo=expo&logoColor=9FC4FF" /></a>
  <a href="https://affinity.jonzhang.dev"><img alt="Affinity" src="https://img.shields.io/badge/EXPLORE_AFFINITY-0A211A?style=for-the-badge&logo=rust&logoColor=72EFB5" /></a>
  <a href="https://relay.jonzhang.dev"><img alt="Relay" src="https://img.shields.io/badge/EXPLORE_RELAY-15152D?style=for-the-badge&logo=go&logoColor=A89CFF" /></a>
  <a href="https://axion.jonzhang.dev"><img alt="Axion" src="https://img.shields.io/badge/EXPLORE_AXION-0A2640?style=for-the-badge&logo=rust&logoColor=7FD1FF" /></a>
  <a href="https://datacurrent.jonzhang.dev"><img alt="DataCurrent" src="https://img.shields.io/badge/EXPLORE_DATACURRENT-162738?style=for-the-badge&logo=postgresql&logoColor=6ED6DF" /></a>
  <a href="https://frasi-jazz-studio.perkyaisle4.chatgpt.site/"><img alt="Frasi" src="https://img.shields.io/badge/EXPLORE_FRASI-563D7C?style=for-the-badge&logo=applemusic&logoColor=white" /></a>
</p>

<p align="center">
  <img alt="Static HTML" src="https://img.shields.io/badge/HTML-static-E34F26?style=flat-square&logo=html5&logoColor=white" />
  <img alt="CSS" src="https://img.shields.io/badge/CSS-responsive-1572B6?style=flat-square&logo=css3&logoColor=white" />
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?style=flat-square&logo=javascript&logoColor=111" />
  <img alt="Public deployment" src="https://img.shields.io/badge/deployment-public-28A68F?style=flat-square" />
</p>

<h1 align="center">Jon Zhang — Portfolio</h1>

<p align="center">
  A responsive, interactive portfolio for a <strong>GenAI / Agentic AI Engineer</strong><br />
  engineering AI systems that orchestrate agents and automate workflows.
</p>

---

## ✦ The experience

The homepage opens in scroll view with **afterglow.**, **Axion**, and **Omnigaze** as featured projects. Switch to page view next to the sky control to browse all nine animated previews and explore individual pages.

| Chapter | What visitors can explore |
| --- | --- |
| **[Homepage](https://jonzhang.dev/)** | Scrollable résumé with expandable roles, featured projects, [tech stack](https://jonzhang.dev/#tech-stack), merged contributions, an [interactive travel map](https://jonzhang.dev/#travel) and contact links |
| **[Page view](https://jonzhang.dev/portfolio/)** | Portrait-led About and three automatically rotating project cards with staggered crossfades |
| **Experience** | Editorial career timeline with consistent impact callouts, technical highlights, and education |
| **Projects** | Nine vertically arranged animated case cards using standardized Focus / Stack / Data / Systems / Status details |
| **[Upstream](https://jonzhang.dev/upstream/)** | Open-source pull requests and bug reports, with GitHub links, statuses, and concise summaries |
| **Contact** | Meeting CTA plus an icon-led directory for email, LinkedIn, GitHub, résumé, Instagram, X, and Facebook |
| **Language** | Instant English and Simplified Chinese views with the visitor’s preference remembered locally |
| **Atmosphere** | A 24-hour interactive sky with continuous motion as visitors move between pages |

## ◎ Design details

- Responsive glass-and-gradient visual system
- GitHub Pages runs `node scripts/build-resume.mjs` to generate the homepage and preserve existing `/resume/` links.
- The [Upstream calendar](https://jonzhang.dev/#upstream) refreshes from [my public GitHub profile](https://github.com/jonxsong) on each deploy and twice daily at 12:17 a.m. and 6:17 p.m. Pacific time. The grid ends today and covers 35 days. The monthly count covers the latest 30 days, and the total starts on November 11, 2026.
- Hash-addressable project cards that open directly from page view
- Portrait-led editorial layout with compact animated project previews
- Experience uses compact marks from [Amdocs via CompaniesLogo](https://companieslogo.com/amdocs/logo/), [EIS](https://www.eisgroup.com/), [Pandio](https://pandio.com/) and [Intel](https://github.com/intel).
- Local project logos and school mascots, with [Northwestern Wildcats](https://www.sportslogos.net/logos/view/2889/Northwestern-Wildcats-Logo/1981/Primary-Logo) and [UC San Diego Tritons](https://www.sportslogos.net/logos/view/681979422018/UC-San-Diego-Tritons-Logo/2018/Secondary-Logo) artwork via [Chris Creamer’s SportsLogos.Net](https://www.sportslogos.net/)
- Custom `JZ.` browser favicon
- Mobile layouts tuned independently from desktop
- Reduced-motion support for visitors who prefer it
- The footer draws my signature on scroll and shows local time in San Jose. Click the signature to replay it.
- A shared counter shows visits and the previous visitor’s country when available. The site stores a timestamp in the browser to avoid counting reloads or layout changes within 30 minutes. The counter keeps a total and a country code, with no city, IP address, or individual visit history.
- The [tech stack icons](dist/resume/tech-stack.svg) come from [my GitHub profile](https://github.com/jonxsong/jonxsong/tree/289651415ad9ecd46c06359081382a51bd9b3feb/assets/tech-stack) and follow the sky theme. See the [icon credits](dist/resume/THIRD-PARTY-NOTICES.txt).
- The travel map uses [Natural Earth](https://www.naturalearthdata.com/) boundaries via [world-atlas](https://github.com/topojson/world-atlas), with local illustrations and approximate locations from [scripts/travel.mjs](scripts/travel.mjs).
- Contribution logos use GitHub organization avatars and the [Claude SEO plugin logo](https://github.com/AgriciDaniel/claude-seo/blob/main/assets/plugin-logo.png).
- No application framework or runtime dependencies

## ⌁ Architecture

The portfolio is structured to answer four questions in order: **Who is Jon? What does he build? Where has he created impact? How can I connect?**

```mermaid
flowchart LR
  A["01 · Discover<br/>About + positioning"] --> B["02 · Explore<br/>Experience + projects"]
  B --> C["03 · Validate<br/>Tech stack + upstream PRs"]
  C --> D["04 · Connect<br/>Meeting + professional links"]

  classDef stage fill:#F5F7FF,stroke:#3367FF,color:#111827,stroke-width:2px;
  class A,B,C,D stage;
  linkStyle default stroke:#7C8DB5,stroke-width:2px;
```

The homepage gives a concise overview, then guides visitors toward detailed projects, work experience, and contributions. The Upstream page connects each summary to the original GitHub discussion.

## ⌘ Project map

```text
jon-portfolio/
├── .github/
│   └── workflows/
│       └── deploy-pages.yml  # GitHub Pages deployment
├── .openai/
│   └── hosting.json          # ChatGPT Sites configuration
├── dist/
│   ├── CNAME                 # jonzhang.dev custom domain
│   ├── assets/
│   │   ├── favicon.svg       # JZ. site mark
│   │   ├── jon-portrait-ink.webp # Homepage face and hair illustration
│   │   ├── jon-portrait-jacket.webp # Full-torso jacket linework
│   │   ├── jon-portrait.png  # Original portrait photo
│   │   └── logos/            # Company, school, project and contribution logos
│   ├── app.js                # Language, time controls and preview animations
│   ├── sky.js                # Shared sky palette, clock and cursor glow
│   ├── resume/               # Scroll view styles, tech icons and travel map
│   ├── contact/index.html    # Meeting and contact directory
│   ├── experience/index.html # Experience route
│   ├── upstream/index.html   # Upstream contributions
│   ├── portfolio/index.html  # Page view with rotating previews
│   ├── projects/index.html   # Project case-card route
│   ├── index.html            # Scrollable homepage, generated on deploy
│   └── styles.css            # Layout and visual system
├── scripts/
│   ├── build-resume.mjs      # Generate the scroll view from the portfolio
│   ├── github-activity.mjs   # Fetch, validate and render GitHub activity
│   ├── resume.html           # One-page template
│   └── travel.mjs            # Destinations and map coordinates
├── docs/
│   └── readme-hero.svg       # Repository artwork
└── README.md
```

## ↗ Links

- **Portfolio:** [jonzhang.dev](https://jonzhang.dev) · [source](https://github.com/jonxsong/jonzhang)
- **Omnigaze:** [omnigaze.jonzhang.dev](https://omnigaze.jonzhang.dev) · [source](https://github.com/jonxsong/omnigaze)
- **afterglow.** [Web app](https://afterglow.jonzhang.dev) · [App Store](https://apps.apple.com/us/app/afterglow-sunset-forecast/id6836620328) · [source](https://github.com/jonxsong/afterglow.)
- **CourtVision:** [courtvision.jonzhang.dev](https://courtvision.jonzhang.dev) · [source](https://github.com/jonxsong/courtvision)
- **Orbit:** [orbit.jonzhang.dev](https://orbit.jonzhang.dev) · [source](https://github.com/jonxsong/orbit)
- **Affinity:** [affinity.jonzhang.dev](https://affinity.jonzhang.dev) · [source](https://github.com/jonxsong/Affinity)
- **Relay:** [relay.jonzhang.dev](https://relay.jonzhang.dev) · [source](https://github.com/jonxsong/Relay)
- **Axion:** [axion.jonzhang.dev](https://axion.jonzhang.dev) · [source](https://github.com/jonxsong/Axion)
- **DataCurrent:** [datacurrent.jonzhang.dev](https://datacurrent.jonzhang.dev) · [source](https://github.com/jonxsong/DataCurrent)
- **Frasi:** [frasi-jazz-studio.perkyaisle4.chatgpt.site](https://frasi-jazz-studio.perkyaisle4.chatgpt.site) · [source](https://github.com/jonxsong/Frasi)
- **GitHub:** [github.com/jonxsong](https://github.com/jonxsong)
- **LinkedIn:** [linkedin.com/in/jonxsong](https://www.linkedin.com/in/jonxsong/)

---

<p align="center">
  <sub>Designed and engineered by Jon Zhang · GenAI × Engineering × Product</sub>
</p>
