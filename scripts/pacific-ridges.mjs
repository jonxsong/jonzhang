// Generate the scenery once so the browser can animate its layers independently.
const { PI, sin, cos } = Math;

function ridge(layer) {
  const points = [];
  for (let x = 0; x <= 1440; x += 2) {
    const u = x / 1440;
    const z = u * 10 + layer * 11;
    const outline = .072 * sin(1.2 * z) + .021 * sin(3.2 * z + layer)
      + .014 * cos(5.5 * z) + .006 * sin(16.1 * z)
      + .003 * sin(z * 43) + .0018 * cos(x * 2.2 + z);
    // The valley beneath the reading column keeps the peaks in the margins.
    const height = .50 + .077 * layer + .20 * sin(PI * u) + outline;
    points.push(x + " " + Math.round(900 * height));
  }
  const depth = Math.round(100 * layer / 6);
  return `<path style="--depth:${depth}%" fill-opacity="${(.28 + layer * .07).toFixed(2)}" d="M0 900L${points.join(" ")}V900Z"/>`;
}

function stars() {
  // Seed the sky so the constellations stay put on navigation.
  let seed = 8321;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const paths = [[], [], [], []];
  const glows = [];
  for (let i = 0; i < 590; i++) {
    const x = Math.round(random() * 1440);
    const y = Math.round(random() * 560);
    const size = Math.floor(random() ** 2.5 * 3.1);
    paths[size].push(`M${x} ${y}h.1`);
    if (size === 3) glows.push(`<circle cx="${x}" cy="${y}" r="6" fill="url(#starlight)"/>`);
  }
  return paths.map((path, i) =>
    `<path opacity="${(.44 + i * .18).toFixed(2)}" stroke-width="${[.85, 1.1, 1.55, 2][i]}" d="${path.join("")}"/>`
  ).join("\n          ") + `<g class="star-glow" stroke="none">${glows.join("")}</g>`;
}

export const ridges = `<svg class="stars" viewBox="0 0 1440 900" preserveAspectRatio="none" focusable="false">
        <defs><radialGradient id="starlight"><stop stop-color="#c7e5ff"/><stop offset="1" stop-color="#9dcaff" stop-opacity="0"/></radialGradient></defs>
        <g stroke="currentColor" stroke-linecap="round">
          ${stars()}
        </g>
      </svg>
      <span class="sky-sun"></span>
      <span class="sky-moon"></span>
      <span class="cirrus"></span>
      <span class="cloud-bank"></span>
      <svg class="pacific-ridges" viewBox="0 0 1440 900" preserveAspectRatio="none" focusable="false">
        <g class="mountains">
          ${Array.from({ length: 7 }, (_, index) => ridge(index)).join("\n          ")}
        </g>
      </svg>`;
