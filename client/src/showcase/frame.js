// Frame maths shared by the curved wall (Showcase.jsx) and the desk editor's
// previews, so what the owner sees in the desk is exactly what the wall shows.
//
// Every project can have its own frame shape (ratio = width / height). The wall
// keeps that shape exactly, whatever sits next to it: a column holding two
// projects simply grows wider or narrower so both keep their shapes. A project
// can also stand on its own as one full-height block.
// Projects left on Auto fill in around them, so the wall still reads as a mosaic.

// Column width for its height when left on Auto: [on computers, on phones].
const RATIO = { wide: [0.56, 0.44], narrow: [0.3, 0.27] };

// Shapes the owner can pick (width : height). Custom is any value in between.
export const SHAPES = [
  { id: 'wide', label: 'Wide', ratio: 16 / 9 },
  { id: 'landscape', label: 'Landscape', ratio: 4 / 3 },
  { id: 'square', label: 'Square', ratio: 1 },
  { id: 'portrait', label: 'Portrait', ratio: 3 / 4 },
  { id: 'tall', label: 'Tall', ratio: 9 / 16 },
];
export const MIN_RATIO = 0.4;
export const MAX_RATIO = 2.2;
export const SOLO_MAX = 1.8; // a full-height block is at most this many times as wide as the wall is tall

// Built-in mix used when both projects in a column are on Auto.
export const AUTO_SPLITS = [0.62, 0.4, 0.7, 0.48, 0.34, 0.58, 0.44, 0.66, 0.52, 0.38];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const cleanRatio = (r) => (Number.isFinite(+r) && +r > 0 ? clamp(+r, MIN_RATIO, MAX_RATIO) : 0);
export const kindOf = (phone) => (phone ? 'narrow' : 'wide');

// Size of one wall column and of its top block, in px.
//   tiles: [{ phone, ratio }]  (one tile = full height on its own)
//   h: wall height; gap: space between blocks; k: column number (for Auto)
export function columnBox(tiles, h, gap, onPhone, k = 0) {
  const base = (t) => h * RATIO[kindOf(t?.phone)][onPhone ? 1 : 0];
  if (tiles.length === 1) {
    const r = cleanRatio(tiles[0].ratio);
    return { w: Math.round(r ? Math.min(r, SOLO_MAX) * h : base(tiles[0])), top: h };
  }
  const room = h - gap;
  const [a, b] = tiles.map((t) => cleanRatio(t?.ratio));
  let w;
  let top;
  if (a && b) {
    w = room / (1 / a + 1 / b); // both keep their exact shapes
    top = w / a;
  } else if (a || b) {
    const r = a || b;
    w = base(a ? tiles[1] : tiles[0]); // the Auto one decides the usual width…
    const own = clamp(w / r, room * 0.22, room * 0.78); // …unless that would squash it
    w = own * r; // the shaped one keeps its shape exactly
    top = a ? own : room - own;
  } else {
    w = base(tiles[0]);
    top = room * AUTO_SPLITS[k % AUTO_SPLITS.length];
  }
  return { w: Math.round(w), top: Math.round(top) };
}

// The wall's columns. Each "stacked" project appears on top of one column and at
// the bottom of another (paired with one about half the list away); each
// "full height" project gets a column of its own. A short list is repeated so
// the wall is always full.
const MIN_COLUMNS = 10;
const fill = (list, n) => (list.length ? Array.from({ length: Math.max(list.length, n) }, (_, k) => list[k % list.length]) : []);
const hash = (s = '') => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);

export function buildColumns(items, isPhone) {
  if (!items.length) return [];
  const solo = items.filter((it) => it.solo);
  const stacked = items.filter((it) => !it.solo);
  const want = (n) => Math.ceil((MIN_COLUMNS * n) / items.length);
  const pair = (list, k, unique) => {
    let off = Math.max(1, Math.floor(list.length / 2));
    while (unique > 1 && off % unique === 0) off += 1;
    return [list[k], list[(k + off) % list.length]];
  };
  const group = (only) => {
    const list = fill(only, want(only.length));
    return list.map((_, k) => ({ kind: kindOf(isPhone(list[k])), tiles: pair(list, k, only.length) }));
  };
  const wide = group(stacked.filter((it) => !isPhone(it)));
  const others = [
    ...group(stacked.filter(isPhone)),
    ...fill(solo, want(solo.length)).map((it) => ({ kind: kindOf(isPhone(it)), tiles: [it] })),
  ];
  // A fixed shuffle so full-height blocks and phone columns mix.
  others.sort((x, y) => hash(x.tiles[0].title) - hash(y.tiles[0].title));
  // Spread them evenly between the wide columns.
  if (!wide.length) return others;
  const cols = [];
  let placed = 0;
  wide.forEach((c, k) => {
    cols.push(c);
    while (placed < Math.round(((k + 1) * others.length) / wide.length)) cols.push(others[placed++]);
  });
  return cols;
}

// Where the picture sits in its frame and how far it is zoomed in.
// x / y: 0–100 (0 0 = top left, 50 0 = top centre); zoom: 1–2.5.
export const DEFAULT_FOCUS = { x: 50, y: 0, zoom: 1 };
const num = (v, lo, hi, d) => (Number.isFinite(+v) && v !== null && v !== '' ? clamp(+v, lo, hi) : d);
export const cleanFocus = (f) => ({
  x: num(f?.x, 0, 100, 50),
  y: num(f?.y, 0, 100, 0),
  zoom: num(f?.zoom, 1, 2.5, 1),
});

// CSS for the <img> inside a frame (it already fills the frame with object-fit: cover).
export function focusStyle(f) {
  const { x, y, zoom } = cleanFocus(f);
  const at = `${x}% ${y}%`;
  return zoom > 1 ? { objectPosition: at, transform: `scale(${zoom})`, transformOrigin: at } : { objectPosition: at };
}
