// Draw the two topographic masks once at build time. The browser can tint
// them with the sky and move each layer without redrawing individual paths.
export function contourMask(phase) {
  const { cos, sin, PI } = Math;
  const rings = [[], []];
  const samples = 64;
  for (let level = 1; level <= 62; level++) {
    const points = [];
    const radius = 10.5 * level;
    // Slow the change in shape so the outer contours stay separated.
    const drift = 22 * Math.log1p(level / 22);
    for (let i = 0; i < samples; i++) {
      const a = i * 2 * PI / samples;
      const r = radius * (1 + .14 * sin(3 * a + drift * .053 + phase)
        + .085 * cos(5 * a - .6 + drift * .046) + .042 * sin(8 * a - drift * .061));
      const x = r * cos(a) + .14 * radius * sin(drift * .095 + phase);
      const y = r * sin(a) * 1.43;
      points.push([x * cos(.5) + y * sin(.5), y * cos(.5) - x * sin(.5)]);
    }
    // Quadratic segments meet at the midpoints with matching tangents.
    const mid = i => points[i].map((n, axis) =>
      Math.round((n + points[(i + 1) % samples][axis]) / 2)).join(" ");
    const curves = points.map(([x, y], i) => `${Math.round(x)} ${Math.round(y)} ${mid(i)}`);
    rings[level % 5 === 0 ? 1 : 0].push(`M${mid(samples - 1)}Q${curves.join(" ")}Z`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-125 -760 750 1520" preserveAspectRatio="none" fill="none" stroke="white">
  <path vector-effect="non-scaling-stroke" stroke-width=".8" opacity=".34" d="${rings[0].join("")}"/>
  <path vector-effect="non-scaling-stroke" stroke-width="1.15" opacity=".56" d="${rings[1].join("")}"/>
</svg>
`;
}
