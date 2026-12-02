// system.js — builds the ribbon data (pure logic, no drawing).
// adapted from Claude, 2026-12-01

const BASE = {
  maxSteps: 320,
  stepLength: 10,
  noiseScale: 0.0018,
  curlStrength: 0.95,
  biasStrength: 0.7,
  edgeMargin: 40,
};

const FLOW_CLUSTERS = [
  {
    name: 'top',
    spawn:   { x1: 0.05, y1: -0.02, x2: 0.95, y2: -0.02 },
    biasDir: { x: 0, y: 1 },
    ribbonCount: 35,
  },
  {
    name: 'bottomRight',
    spawn:   { x1: 1.02, y1: 0.55, x2: 1.02, y2: 0.95 },
    biasDir: { x: -1, y: 0 },
    ribbonCount: 22,
  },
];

const DISCS = [
  {
    name: 'disc',
    cx: 0.5, cy: 0.5,
    outerR: 0.42,       // fraction of min(width, height)
    innerR: 0.06,
    ringCount: 10,
    segments: 160,
    tilt: 0.42,         // 1 = face-on circle, 0 = edge-on line
    rotation: -0.45,    // radians, around the disc's center
  },
];

function buildFlowCluster(cluster, width, height, time) {
  const cfg = { ...BASE, ...cluster };
  const ribbons = [];

  for (let i = 0; i < cfg.ribbonCount; i++) {
    const t = cfg.ribbonCount === 1 ? 0.5 : i / (cfg.ribbonCount - 1);
    const startX = lerp(cluster.spawn.x1, cluster.spawn.x2, t) * width;
    const startY = lerp(cluster.spawn.y1, cluster.spawn.y2, t) * height;

    const points = [{ x: startX, y: startY }];
    let x = startX;
    let y = startY;

    for (let s = 0; s < cfg.maxSteps; s++) {
      const n = noise(x * cfg.noiseScale, y * cfg.noiseScale, time);
      const angle = n * TWO_PI * cfg.curlStrength;

      const dx = cos(angle) * cfg.stepLength + cfg.biasStrength * cfg.stepLength * cluster.biasDir.x;
      const dy = sin(angle) * cfg.stepLength + cfg.biasStrength * cfg.stepLength * cluster.biasDir.y;

      x += dx;
      y += dy;
      points.push({ x, y });

      if (x < -cfg.edgeMargin || x > width + cfg.edgeMargin) break;
      if (y < -cfg.edgeMargin || y > height + cfg.edgeMargin) break;
    }

    ribbons.push({ cluster: cluster.name, points, closed: false });
  }

  return ribbons;
}

function buildDisc(disc, width, height) {
  const size = Math.min(width, height);
  const cx = disc.cx * width;
  const cy = disc.cy * height;
  const outer = disc.outerR * size;
  const inner = disc.innerR * size;
  const cosR = Math.cos(disc.rotation);
  const sinR = Math.sin(disc.rotation);

  function ringAt(r) {
    const points = [];
    for (let s = 0; s < disc.segments; s++) {
      const a = (s / disc.segments) * TWO_PI;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r * disc.tilt;
      const rx = px * cosR - py * sinR;
      const ry = px * sinR + py * cosR;
      points.push({ x: cx + rx, y: cy + ry });
    }
    return points;
  }

  const shapes = [];
  shapes.push({ cluster: disc.name, points: ringAt(outer), closed: true, role: 'face' });

  for (let i = 0; i < disc.ringCount; i++) {
    const t = disc.ringCount === 1 ? 0.5 : i / (disc.ringCount - 1);
    shapes.push({ cluster: disc.name, points: ringAt(lerp(inner, outer, t)), closed: true, role: 'ring' });
  }

  shapes.push({ cluster: disc.name, points: ringAt(inner), closed: true, role: 'hole' });
  return shapes;
}

function buildRibbons(width, height, time) {
  const all = [];

  const groups = [
    ...FLOW_CLUSTERS.map(c => buildFlowCluster(c, width, height, time)),
    ...DISCS.map(d => buildDisc(d, width, height)),
  ];

  for (const group of groups) {
    for (let i = 0; i < group.length; i++) {
      const r = group[i];
      r.localId = i;
      r.id = all.length;
      all.push(r);
    }
  }

  return all;
}
