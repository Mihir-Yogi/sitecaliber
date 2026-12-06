// Dot-matrix hands, sampled live from the two cut-outs of the reference image.
//
// Every frame both hands are drawn into tiny offscreen "fields" (one pixel per
// dot), and each field pixel becomes a dot: its size from coverage and shade,
// its colour from the hand's palette (warm skin, or neon #4AA5D4).
//
// Timeline: on load the dots assemble while the hands glide in from the sides
// and stop just short of touching, then breathe gently. setTouch(true) closes
// the gap until the fingertips meet and a spark of dots bursts between them.
import humanUrl from './human.png';
import techUrl from './tech.png';
import SRC from './source.json';

const TAU = Math.PI * 2;
const LEVELS = [0, 0.26, 0.52, 0.78, 1];
const SKIN = ['#5b2f1d', '#9a5836', '#c9865c', '#e8b796', '#f5d2b4']; // dark outline → highlight
const NEON = ['#9ad8f2', '#4aa5d4', '#1f86bf'];                       // glow → line → core
const SPARK = ['#e8b796', '#4aa5d4', '#f2c9a4', '#7cc6ea', '#111111'];
const VIEW = [96, 604]; // source x span of both whole hands (human wrist → neon knuckles)
const ARM_BAND = 60;    // outer source slice of each arm that may stretch to the screen edge
const INTRO = 2.2;      // seconds for the hands to glide in
const TOUCH_IN = 0.55;  // seconds to close the gap
const TOUCH_OUT = 0.45;

const fract = (x) => x - Math.floor(x);
const hash = (a, b) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function createDotHands(canvas, { anchor } = {}) {
  const ctx = canvas.getContext('2d');
  const fH = document.createElement('canvas');
  const fT = document.createElement('canvas');
  const cH = fH.getContext('2d', { willReadFrequently: true });
  const cT = fT.getContext('2d', { willReadFrequently: true });
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const tipMidX = (SRC.humanTip[0] + SRC.techTip[0]) / 2;
  const tipMidY = (SRC.humanTip[1] + SRC.techTip[1]) / 2;
  const srcGap = SRC.techTip[0] - SRC.humanTip[0];
  const tipDy = SRC.humanTip[1] - SRC.techTip[1];
  const below = SRC.bounds[1] - tipMidY;

  let human = null, tech = null;
  let W = 0, H = 0, DPR = 1, step = 8, rowStep = 12, cols = 0, rows = 0, R = 3;
  let s = 1, x0 = 0, y0 = 0, tipX = 0, tipY = 0;
  let seeds = new Float32Array(0);
  let raf = 0, t0 = 0, last = 0, touching = false, k = 0;

  function layout() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);

    step = Math.max(4.5, W / 220);
    rowStep = step * 1.5;
    cols = Math.ceil(W / step);
    rows = Math.ceil(H / rowStep);
    R = step * 0.47;
    fH.width = fT.width = cols;
    fH.height = fT.height = rows;
    seeds = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++)
        seeds[j * cols + i] = 0.6 * hash(i, j) + 0.4 * hash(j * 3.1, 7.7);

    const a = anchor?.()?.getBoundingClientRect();
    const btnBottom = a ? a.bottom - r.top : H * 0.55;
    const portrait = H > W;

    if (portrait) {
      // Phones: both whole hands (wrist to knuckles) inside the screen width,
      // with the fingertips a little under the button, so it never hides them.
      // The hero ends just under the hands (see styles.css), so only the part
      // of the hands below the fingertips has to fit in the room left.
      tipY = btnBottom + 20;
      const roomH = Math.max(60, H - 12 - tipY);
      s = Math.max(0.3, Math.min((W * 0.96) / (VIEW[1] - VIEW[0]), roomH / below));
    } else {
      // Desktop: fingertips a little under the button (clear of it); hands as wide as the screen,
      // ending near the bottom of the screen.
      tipY = btnBottom + Math.max(24, H * 0.034);
      const sW = (W * 1.06) / SRC.width;
      const sH = (H * 0.97 - tipY) / below;
      s = Math.max(0.3, Math.min(sW, sH));
    }
    tipX = W / 2;
    x0 = tipX - tipMidX * s;
    y0 = tipY - tipMidY * s;
  }

  // Draw one hand into a field, stretching its outer arm slice to the edge if needed.
  function drawHand(c, img, left, dx, dy) {
    c.setTransform(cols / W, 0, 0, rows / H, 0, 0);
    const X = (sx) => x0 + sx * s + dx;
    const top = y0 + dy, h = SRC.height * s;
    if (left) {
      const edge = Math.min(-2, X(0));
      c.drawImage(img, 0, 0, ARM_BAND, SRC.height, edge, top, X(ARM_BAND) - edge + 0.5, h);
      c.drawImage(img, ARM_BAND, 0, SRC.width - ARM_BAND, SRC.height, X(ARM_BAND), top, (SRC.width - ARM_BAND) * s, h);
    } else {
      const xb = SRC.width - ARM_BAND;
      const edge = Math.max(W + 2, X(SRC.width));
      c.drawImage(img, 0, 0, xb, SRC.height, X(0), top, xb * s + 0.5, h);
      c.drawImage(img, xb, 0, ARM_BAND, SRC.height, X(xb), top, edge - X(xb), h);
    }
  }

  function field(c, img, left, dx, dy) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cols, rows);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    drawHand(c, img, left, dx, dy);
    return c.getImageData(0, 0, cols, rows).data;
  }

  function render(time, dt) {
    if (!human || !cols) return;
    const t = time;

    // How far in the hands are: 0 = far apart, 1 = resting just short of touch.
    const arrive = reduce ? 1 : easeOut(t / INTRO);
    k = reduce
      ? (touching ? 1 : 0)
      : clamp(k + (touching ? dt / TOUCH_IN : -dt / TOUCH_OUT), 0, 1);
    const kt = easeOut(k);

    const apart = (1 - arrive) * W * 0.24;
    const breathe = reduce ? 0 : Math.sin(t * 0.9) * 5 * (1 - kt) * arrive;
    const bob = reduce ? 0 : Math.sin(t * 0.7) * 3 * (1 - kt);
    const close = kt * ((srcGap * s) / 2 - 1);
    const dxL = -apart + breathe + close;
    const dxR = apart - breathe - close;
    const dyL = bob - (kt * tipDy * s) / 2;
    const dyR = -bob + (kt * tipDy * s) / 2;

    const dH = field(cH, human, true, dxL, dyL);
    const dT = field(cT, tech, false, dxR, dyR);

    const assemble = reduce ? 2 : t / 1.4; // dots appear in a scattered order
    const tick = Math.floor(t * 6);
    const skin = SKIN.map(() => new Path2D());
    const neon = NEON.map(() => new Path2D());

    for (let j = 0; j < rows; j++) {
      const y = (j + 0.5) * rowStep;
      const glitch = !reduce && hash(j, tick) > 0.985 ? Math.round((hash(tick, j) - 0.5) * 6) : 0;
      for (let i = 0; i < cols; i++) {
        const seed = seeds[j * cols + i];
        if (seed > assemble) continue;
        const si = clamp(i - glitch, 0, cols - 1);
        const p = (j * cols + si) * 4;
        const aH = dH[p + 3] / 255;
        const aT = dT[p + 3] / 255;
        if (aH < 0.08 && aT < 0.08) continue;

        let v, path;
        if (aH >= aT) {
          const L = (0.3 * dH[p] + 0.59 * dH[p + 1] + 0.11 * dH[p + 2]) / 255;
          const bucket = L < 0.3 ? 0 : L < 0.47 ? 1 : L < 0.62 ? 2 : L < 0.76 ? 3 : 4;
          v = aH * (0.55 + 0.45 * smooth(0.95, 0.35, L)); // darker skin = bigger dot
          path = skin[bucket];
        } else {
          const L = (dT[p + 1] + dT[p + 2]) / 510;
          const bucket = aT < 0.45 ? 0 : L > 0.86 ? 2 : 1;
          v = aT;
          path = neon[bucket];
        }
        v *= 0.88 + 0.12 * Math.sin(t * 3 + seed * 40); // shimmer
        // dots that have only just appeared start small
        v *= smooth(seed, seed + 0.15, assemble);

        let level = 0;
        for (let q = LEVELS.length - 1; q > 0; q--) {
          if (v >= LEVELS[q] - 0.13) { level = q; break; }
        }
        if (!level) continue;
        const r = level === 1 ? R * 0.38 : R * LEVELS[level];
        const x = (i + 0.5) * step;
        path.moveTo(x + r, y);
        path.arc(x, y, r, 0, TAU);
      }
    }

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    SKIN.forEach((c, n) => { ctx.fillStyle = c; ctx.fill(skin[n]); });
    NEON.forEach((c, n) => { ctx.fillStyle = c; ctx.fill(neon[n]); });
    if (kt > 0.02) drawSpark(t, kt);
  }

  // A burst of dots where the fingertips meet, in skin, neon and ink.
  function drawSpark(t, kt) {
    const cx = tipX;
    const cy = tipY;
    const reach = Math.min(W, 1600) * 0.05;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, reach * 0.9);
    g.addColorStop(0, `rgba(255,214,170,${0.55 * kt})`);
    g.addColorStop(0.5, `rgba(90,190,235,${0.18 * kt})`);
    g.addColorStop(1, 'rgba(90,190,235,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, reach * 0.9, 0, TAU);
    ctx.fill();

    for (let p = 0; p < 54; p++) {
      const ang = hash(p, 1.3) * TAU;
      const life = fract(t * (0.35 + hash(p, 4.1) * 0.4) + hash(p, 5.9));
      const dist = reach * (0.15 + hash(p, 2.7) * 0.85) * (0.35 + life * 0.75) * kt;
      const twinkle = hash(p, Math.floor(t * 8)) > 0.2 ? 1 : 0;
      const a = (1 - life) * kt * twinkle;
      if (a < 0.05) continue;
      // snap to the dot grid so the spark reads as part of the matrix
      const x = Math.round((cx + Math.cos(ang) * dist) / step - 0.5) * step + step / 2;
      const y = Math.round((cy + Math.sin(ang) * dist * 0.8) / rowStep - 0.5) * rowStep + rowStep / 2;
      ctx.globalAlpha = a;
      ctx.fillStyle = SPARK[p % SPARK.length];
      ctx.beginPath();
      ctx.arc(x, y, R * (0.45 + 0.4 * hash(p, 8.8)), 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    render((now - t0) / 1000, dt);
    raf = requestAnimationFrame(loop);
  };

  const ro = new ResizeObserver(layout);
  ro.observe(canvas);
  layout();

  let destroyed = false;
  Promise.all([loadImage(humanUrl), loadImage(techUrl)]).then(([h, tImg]) => {
    if (destroyed) return; // torn down while the images were loading
    human = h;
    tech = tImg;
    t0 = last = performance.now();
    raf = requestAnimationFrame(loop);
  });

  return {
    setTouch(v) { touching = !!v; },
    relayout: layout,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
    },
  };
}
