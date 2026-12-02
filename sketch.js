// sketch.js — p5 entry point: draw loop + SVG export shortcut.
// adapted from Claude, 2026-12-01

const TARGET_W = 2160;
const TARGET_H = 3840;
const ASPECT = TARGET_W / TARGET_H;

let CANVAS_W;
let CANVAS_H;
let ribbons = [];
let timeOffset = 0;

function computeCanvasSize() {
  const h = windowHeight;
  const w = h * ASPECT;
  return { w, h };
}

function setup() {
  const { w, h } = computeCanvasSize();
  CANVAS_W = w;
  CANVAS_H = h;
  createCanvas(CANVAS_W, CANVAS_H);
  noiseSeed(42);
  frameRate(60);
}

function windowResized() {
  const { w, h } = computeCanvasSize();
  CANVAS_W = w;
  CANVAS_H = h;
  resizeCanvas(CANVAS_W, CANVAS_H);
}

function draw() {
  timeOffset += 0.002;
  ribbons = buildRibbons(CANVAS_W, CANVAS_H, timeOffset);
  drawRibbonsCanvas(ribbons);
}

function keyPressed() {
  if (key === 's' || key === 'S') {
    const svg = ribbonsToSVG(ribbons, CANVAS_W, CANVAS_H);
    downloadSVG(svg);
  }
}
