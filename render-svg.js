// render-svg.js — turns the current scene into a colored SVG string + triggers download.
// Mirrors what the screen renderer draws, minus the grain (which is raster-only).
// adapted from Claude, 2026-12-01

function pathD(points, closed) {
  if (points.length < 2) return '';
  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
  return d + (closed ? ' Z' : '');
}

function rgbStr(arr) {
  return `rgb(${arr[0]},${arr[1]},${arr[2]})`;
}

function ribbonsToSVG(ribbons, width, height) {
  const face = ribbons.find(r => r.role === 'face');
  const rings = ribbons.filter(r => r.role === 'ring');
  const hole = ribbons.find(r => r.role === 'hole');
  const flow = ribbons.filter(r => !r.role);

  const defs = [];
  const faceData = face ? computeDiscBlobs(face) : null;

  if (face && faceData) {
    defs.push(`    <clipPath id="disc-face-clip"><path d="${pathD(face.points, true)}"/></clipPath>`);
    faceData.blobs.forEach((b, i) => {
      defs.push(
`    <radialGradient id="blob-${i}" cx="${b.cx.toFixed(2)}" cy="${b.cy.toFixed(2)}" r="${b.radius.toFixed(2)}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="hsl(${b.hue},90%,70%)" stop-opacity="${BLOB_PEAK_ALPHA}"/>
      <stop offset="0.5" stop-color="hsl(${b.hue},90%,70%)" stop-opacity="${(BLOB_PEAK_ALPHA * 0.45).toFixed(3)}"/>
      <stop offset="1" stop-color="hsl(${b.hue},90%,70%)" stop-opacity="0"/>
    </radialGradient>`);
    });
  }

  const flowPaths = flow.map(r => {
    const base = CLUSTER_HUES[r.cluster] ?? 0;
    const hue = ((base + r.id * 2.3 + frameCount * 0.25) % 360).toFixed(2);
    return `      <path d="${pathD(r.points, r.closed)}" fill="none" stroke="hsla(${hue},90%,65%,0.55)" stroke-width="1.4"/>`;
  }).join('\n');

  const discFace = (face && faceData) ? `    <g clip-path="url(#disc-face-clip)">
      <path d="${pathD(face.points, true)}" fill="${rgbStr(DISC_BG)}"/>
${faceData.blobs.map((b, i) => `      <rect x="${(b.cx - b.radius).toFixed(2)}" y="${(b.cy - b.radius).toFixed(2)}" width="${(b.radius * 2).toFixed(2)}" height="${(b.radius * 2).toFixed(2)}" fill="url(#blob-${i})"/>`).join('\n')}
    </g>` : '';

  const ringPaths = rings.map(r =>
    `      <path d="${pathD(r.points, true)}" fill="none" stroke="rgba(255,255,255,${RING_ALPHA})" stroke-width="1"/>`
  ).join('\n');

  const holePath = hole
    ? `    <path d="${pathD(hole.points, true)}" fill="${rgbStr(BG)}"/>`
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}px" height="${height}px" viewBox="0 0 ${width} ${height}">
  <defs>
${defs.join('\n')}
  </defs>
  <rect x="0" y="0" width="${width}" height="${height}" fill="${rgbStr(BG)}"/>
  <g id="flow-ribbons">
${flowPaths}
  </g>
${discFace}
  <g id="disc-rings">
${ringPaths}
  </g>
${holePath}
</svg>`;
}

function downloadSVG(svgString, filename = 'Gu_FinalProject_frame.svg') {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
