// Frame maths shared by the curved wall (Showcase.jsx) and the desk editor's
// previews, so what the owner sees in the desk is exactly what the wall shows.
//
// Each wall column holds two screens stacked. A column is `ratio` times as wide
// as it is tall; a screen takes `share` of the column's height. So a screen's
// frame is (ratio / share) wide for every 1 tall.

// How wide a column is for its height: [on computers, on phones].
const RATIO = { wide: [0.56, 0.44], narrow: [0.3, 0.27] };

// Frame sizes the owner can pick. Auto lets the wall mix shapes for variety.
export const SIZES = {
  auto: { label: 'Auto', share: null, note: 'The wall picks a shape, so it may be shorter or taller each time it appears.' },
  short: { label: 'Short', share: 0.36, note: 'A short, wide frame. Shows the top strip, good for a header or banner.' },
  medium: { label: 'Medium', share: 0.5, note: 'An even frame. Shows a good part of the first screen.' },
  tall: { label: 'Tall', share: 0.66, note: 'A tall frame. Shows the most of the page.' },
};

// Built-in mix used for Auto screens (the top screen's share of each column).
export const AUTO_SPLITS = [0.62, 0.4, 0.7, 0.48, 0.34, 0.58, 0.44, 0.66, 0.52, 0.38];

export const sizeShare = (size) => SIZES[size]?.share ?? null;

// Width / height of a screen's frame.
//   kind:   'wide' (computer screenshot) or 'narrow' (phone screenshot)
//   share:  part of the column it takes (0–1)
//   onPhone: the visitor is on a phone (columns are a little narrower there)
export const frameAspect = (kind, share, onPhone = false) => RATIO[kind][onPhone ? 1 : 0] / share;

// How a column splits between its top and bottom screen. A screen with a set
// size keeps it; if both have one they share the column in proportion; with
// none the column uses its place in the built-in mix.
export function columnSplit(top, bottom, k) {
  const a = sizeShare(top?.size);
  const b = sizeShare(bottom?.size);
  if (a && b) return a / (a + b);
  if (a) return a;
  if (b) return 1 - b;
  return AUTO_SPLITS[k % AUTO_SPLITS.length];
}

// Where the picture sits in its frame and how far it is zoomed in.
// x / y: 0–100 (0 0 = top left, 50 0 = top centre); zoom: 1–2.5.
export const DEFAULT_FOCUS = { x: 50, y: 0, zoom: 1 };
const clamp = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
export const cleanFocus = (f) => ({
  x: clamp(f?.x, 0, 100, 50),
  y: clamp(f?.y, 0, 100, 0),
  zoom: clamp(f?.zoom, 1, 2.5, 1),
});

// CSS for the <img> inside a frame (it already fills the frame with object-fit: cover).
export function focusStyle(f) {
  const { x, y, zoom } = cleanFocus(f);
  const at = `${x}% ${y}%`;
  return zoom > 1 ? { objectPosition: at, transform: `scale(${zoom})`, transformOrigin: at } : { objectPosition: at };
}
