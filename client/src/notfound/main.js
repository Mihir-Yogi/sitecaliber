import gsap from 'gsap';
import './notfound.css';
import { loadGA } from '../ga.js';
import { off } from '../track.js';

// Count broken links in Google Analytics too (shows as the "Page not found" title).
if (!off()) loadGA();

// The 404 page: "404" drawn in dots, like the dot portrait on the home page.
// The dots part around the pointer, scatter on a click or tap, and settle
// back into place. The loop runs on GSAP's ticker; everything else is GSAP too.

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const INK = [34, 34, 34]; // #222, never pure black

// The missing address, shortened so a long link can't break the layout.
const pathEl = document.querySelector('.nf-path');
let path = location.pathname + location.search;
try {
  path = decodeURIComponent(path);
} catch {
  /* keep the raw address */
}
path = path.replace(/\s+/g, ' ');
const max = window.innerWidth < 600 ? 30 : 48;
pathEl.textContent = path === '/404.html' || path === '/404' ? 'This page' : path.length > max ? `${path.slice(0, max - 1)}…` : path;
pathEl.title = path;

const canvas = document.querySelector('.nf-dots');
const stage = document.querySelector('.nf-stage');
const ctx = canvas.getContext('2d');

let W = 0;
let H = 0;
let dpr = 1;
let gap = 10;
let radius = 3;
let dots = []; // { hx, hy, x, y, vx, vy, s, phase }
const pointer = { x: -1e4, y: -1e4, active: false, r: 90 };
let t = 0;

// Sample the "404" glyphs onto a grid of dots.
function build() {
  const box = stage.getBoundingClientRect();
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = Math.round(box.width);
  H = Math.round(Math.min(box.width * 0.42, 380));
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.height = `${H}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  gap = W < 520 ? 7 : W < 900 ? 9 : 10.5;
  radius = gap * 0.31;
  pointer.r = Math.max(60, Math.min(120, W * 0.11));

  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const o = off.getContext('2d', { willReadFrequently: true });
  o.fillStyle = '#000';
  o.textAlign = 'center';
  o.textBaseline = 'middle';
  let size = H * 1.02;
  o.font = `600 ${size}px Inter, system-ui, sans-serif`;
  const wide = o.measureText('404').width;
  if (wide > W * 0.94) {
    size *= (W * 0.94) / wide;
    o.font = `600 ${size}px Inter, system-ui, sans-serif`;
  }
  o.fillText('404', W / 2, H / 2 + size * 0.04);
  const data = o.getImageData(0, 0, W, H).data;

  dots = [];
  for (let y = gap / 2; y < H; y += gap) {
    for (let x = gap / 2; x < W; x += gap) {
      if (data[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 128) {
        dots.push({ hx: x, hy: y, x, y, vx: 0, vy: 0, s: 1, phase: Math.random() * Math.PI * 2 });
      }
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  for (const d of dots) {
    // Dots that are pushed away grow a little and fade slightly.
    const dx = d.x - d.hx;
    const dy = d.y - d.hy;
    const away = Math.min(1, Math.hypot(dx, dy) / (gap * 6));
    const r = radius * d.s * (1 + away * 0.45);
    ctx.fillStyle = `rgba(${INK[0]},${INK[1]},${INK[2]},${1 - away * 0.35})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function step(_time, deltaMs) {
  const k = Math.min(deltaMs, 40) / 16.67; // frame-rate independent
  t += 0.016 * k;
  const pr2 = pointer.r * pointer.r;
  for (const d of dots) {
    // A gentle breathing drift keeps the shape alive.
    const tx = d.hx + Math.sin(t * 1.3 + d.phase) * 0.6;
    const ty = d.hy + Math.cos(t * 1.1 + d.phase) * 0.6;
    d.vx += (tx - d.x) * 0.045 * k;
    d.vy += (ty - d.y) * 0.045 * k;

    if (pointer.active) {
      const px = d.x - pointer.x;
      const py = d.y - pointer.y;
      const q = px * px + py * py;
      if (q < pr2 && q > 0.01) {
        const dist = Math.sqrt(q);
        const f = (1 - dist / pointer.r) ** 2 * 3.2 * k;
        d.vx += (px / dist) * f;
        d.vy += (py / dist) * f;
      }
    }

    const damp = 0.86 ** k;
    d.vx *= damp;
    d.vy *= damp;
    d.x += d.vx * k;
    d.y += d.vy * k;
  }
  draw();
}

// A click or tap sends a shockwave out from that point.
function burst(x, y) {
  const reach = Math.max(W, H) * 0.7;
  for (const d of dots) {
    const px = d.x - x;
    const py = d.y - y;
    const dist = Math.hypot(px, py) || 1;
    if (dist > reach) continue;
    const f = (1 - dist / reach) ** 1.6 * 26;
    d.vx += (px / dist) * f + (Math.random() - 0.5) * 3;
    d.vy += (py / dist) * f + (Math.random() - 0.5) * 3;
  }
  ring(x, y);
}

// The visible ripple for a burst.
function ring(x, y) {
  const el = document.createElement('span');
  el.className = 'nf-ring';
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  stage.appendChild(el);
  gsap.fromTo(el, { scale: 0.2, autoAlpha: 0.5 }, { scale: 6, autoAlpha: 0, duration: 0.9, ease: 'power3.out', onComplete: () => el.remove() });
}

const local = (e) => {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};

function wire() {
  canvas.addEventListener('pointermove', (e) => {
    const p = local(e);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = local(e);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
    burst(p.x, p.y);
    hint();
  });
  const leave = () => {
    pointer.active = false;
  };
  canvas.addEventListener('pointerleave', leave);
  canvas.addEventListener('pointercancel', leave);
  canvas.addEventListener('pointerup', (e) => e.pointerType !== 'mouse' && leave());
}

// The hint fades once someone has played with the dots.
let hinted = false;
function hint() {
  if (hinted) return;
  hinted = true;
  gsap.to('.nf-hint', { autoAlpha: 0, y: 6, duration: 0.6, ease: 'power2.out', delay: 0.8 });
}

// Page arrival: the dots fly in from a scatter and assemble into "404",
// while the copy rises in.
function arrive() {
  const cx = W / 2;
  const cy = H / 2;
  for (const d of dots) {
    const a = Math.random() * Math.PI * 2;
    const dist = Math.max(W, H) * (0.35 + Math.random() * 0.5);
    d.x = cx + Math.cos(a) * dist;
    d.y = cy + Math.sin(a) * dist * 0.6;
    d.s = 0;
  }
  gsap.to(dots, { s: 1, duration: 0.8, ease: 'power2.out', stagger: { amount: 0.6, from: 'random' } });
  gsap.from('[data-in]', { y: 26, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.09, delay: 0.1 });
  gsap.from('.nf-hint', { autoAlpha: 0, duration: 0.8, delay: 1.6 });
}

async function start() {
  // The glyphs need the real font before they are sampled.
  try {
    await Promise.race([document.fonts.load('600 200px Inter'), new Promise((r) => setTimeout(r, 1500))]);
  } catch {
    /* fall back to the system font */
  }
  build();

  if (reduced) {
    draw();
    document.querySelector('.nf-hint').hidden = true;
  } else {
    arrive();
    wire();
    gsap.ticker.add(step);
  }

  // Rebuild on resize (width only, so mobile toolbars don't cause a jump).
  let lastW = W;
  let timer;
  new ResizeObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (Math.round(stage.getBoundingClientRect().width) === lastW) return;
      build();
      lastW = W;
      draw();
    }, 120);
  }).observe(stage);
}

start();
