// render-canvas.js — draws ribbons to the p5 canvas in color.
// adapted from Claude, 2026-12-01

const BG = [10, 6, 20];
const CLUSTER_HUES = { top: 300, bottomRight: 170 };
const DISC_BG = [238, 232, 245];
const DISC_PALETTE = [300, 165, 20, 55, 210];
const BLOB_COUNT = 7;
const BLOB_PEAK_ALPHA = 0.9;
const FLOW_SPEED = 0.0035;
const RING_ALPHA = 0.18;
const GRAIN_AMOUNT = 22;

function drawShape(r) {
  beginShape();
  for (const p of r.points) vertex(p.x, p.y);
  endShape(r.closed ? CLOSE : undefined);
}

function computeDiscBlobs(face) {
  const xs = face.points.map(p => p.x);
  const ys = face.points.map(p => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const w = maxX - minX, h = maxY - minY;
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const span = Math.max(w, h);

  const t = frameCount * FLOW_SPEED;
  const blobs = [];
  for (let i = 0; i < BLOB_COUNT; i++) {
    const seed = i * 137.5;
    const phase = i * 523.7;
    const a = (i / BLOB_COUNT) * TWO_PI;
    const jitter = 1 + (noise(seed, 500) - 0.5) * 0.5;
    const hx = cx + Math.cos(a) * w * 0.375 * jitter;
    const hy = cy + Math.sin(a) * h * 0.375 * jitter;
    const pt = t * (0.3 + noise(seed, 400) * 1.5);
    const st = t * (0.3 + noise(seed, 440) * 1.5);
    const gx = hx + (noise(seed, 0 + phase, pt) - 0.5) * w * 0.25;
    const gy = hy + (noise(seed, 100 + phase, pt) - 0.5) * h * 0.25;
    const radius = span * (0.35 + noise(seed, 300 + phase, st) * 0.4);
    const hue = DISC_PALETTE[i % DISC_PALETTE.length];
    blobs.push({ cx: gx, cy: gy, radius, hue });
  }
  return { blobs, bounds: { minX, minY, w, h } };
}

function drawDiscFace(face) {
  const { blobs, bounds } = computeDiscBlobs(face);
  const ctx = drawingContext;
  ctx.save();
  ctx.beginPath();
  face.points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath();
  ctx.clip();

  noStroke();
  fill(DISC_BG[0], DISC_BG[1], DISC_BG[2]);
  rect(bounds.minX, bounds.minY, bounds.w, bounds.h);

  for (const b of blobs) {
    const grad = ctx.createRadialGradient(b.cx, b.cy, 0, b.cx, b.cy, b.radius);
    grad.addColorStop(0,   `hsla(${b.hue},90%,70%,${BLOB_PEAK_ALPHA})`);
    grad.addColorStop(0.5, `hsla(${b.hue},90%,70%,${BLOB_PEAK_ALPHA * 0.45})`);
    grad.addColorStop(1,   `hsla(${b.hue},90%,70%,0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(b.cx - b.radius, b.cy - b.radius, b.radius * 2, b.radius * 2);
  }
  ctx.restore();
}

function drawGrain() {
  if (GRAIN_AMOUNT <= 0) return;
  loadPixels();
  for (let i = 0; i < pixels.length; i += 4) {
    const n = (Math.random() - 0.5) * GRAIN_AMOUNT * 2;
    pixels[i]     = Math.max(0, Math.min(255, pixels[i]     + n));
    pixels[i + 1] = Math.max(0, Math.min(255, pixels[i + 1] + n));
    pixels[i + 2] = Math.max(0, Math.min(255, pixels[i + 2] + n));
  }
  updatePixels();
}

function drawRibbonsCanvas(ribbons) {
  background(BG[0], BG[1], BG[2]);

  for (const r of ribbons) {
    if (r.role === 'face') { drawDiscFace(r); continue; }
    if (r.role === 'hole') { noStroke(); fill(BG[0], BG[1], BG[2]); drawShape(r); continue; }
    if (r.role === 'ring') { noFill(); strokeWeight(1); stroke(`hsla(0,0%,100%,${RING_ALPHA})`); drawShape(r); continue; }
    const base = CLUSTER_HUES[r.cluster] ?? 0;
    const hue = (base + r.id * 2.3 + frameCount * 0.25) % 360;
    noFill();
    strokeWeight(1.4);
    stroke(`hsla(${hue},90%,65%,0.55)`);
    drawShape(r);
  }

  drawGrain();
}
