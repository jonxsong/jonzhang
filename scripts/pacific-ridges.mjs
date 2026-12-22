// Generate the scenery once so the browser only animates light and mist.
const { PI, sin, cos } = Math;

function ridge(layer) {
  const points = [];
  for (let x = 0; x <= 1440; x += 3) {
    const u = x / 1440;
    const z = u * 10 + layer * 11;
    const outline = .072 * sin(1.2 * z) + .021 * sin(3.2 * z + layer)
      + .014 * cos(5.5 * z) + .006 * sin(16.1 * z) + .002 * sin(z * 43);
    // The valley beneath the reading column keeps the peaks in the margins.
    const height = .50 + .077 * layer + .20 * sin(PI * u) + outline;
    points.push(x + " " + Math.round(900 * height));
  }
  const depth = Math.round(100 * layer / 6);
  return `<path style="--depth:${depth}%" fill-opacity="${(.28 + layer * .07).toFixed(2)}" d="M0 900L${points.join(" ")}V900Z"/>`;
}

function stars() {
  // Keep the same sky when switching pages.
  let seed = 8321;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const paths = [[], [], []];
  for (let i = 0; i < 150; i++) {
    const x = Math.round(random() * 1440);
    const y = Math.round(random() * 520);
    paths[Math.floor(random() * 3)].push(`M${x} ${y}h.1`);
  }
  return paths.map((path, i) =>
    `<path opacity="${.2 + i * .18}" stroke-width="${1 + i * .6}" d="${path.join("")}"/>`
  ).join("\n          ");
}

export const ridges = `<svg class="pacific-ridges" viewBox="0 0 1440 900" preserveAspectRatio="none" focusable="false">
        <g class="stars" stroke="currentColor" stroke-linecap="round">
          ${stars()}
        </g>
        <g class="mountains">
          ${Array.from({ length: 7 }, (_, index) => ridge(index)).join("\n          ")}
        </g>
      </svg>`;
