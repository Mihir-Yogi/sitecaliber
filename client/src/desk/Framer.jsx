import { useLayoutEffect, useRef, useState } from 'react';
import {
  DEFAULT_FOCUS, MAX_RATIO, MIN_RATIO, SHAPES, SOLO_MAX,
  buildColumns, cleanFocus, cleanRatio, columnBox, focusStyle,
} from '../showcase/frame.js';

// "How it shows on the wall": the owner gives this project its own block shape,
// chooses whether it shares a column or stands alone at full height, drags the
// screenshot to pick the part that shows, and sees the whole wall with it in
// place. Everything uses the wall's own maths (showcase/frame.js).

const ME = '__editing';

// The part of the image (0–1 of its width/height) that a frame of this shape shows.
function visibleBox(iw, ih, aspect, f) {
  const s = Math.max(aspect / iw, 1 / ih); // object-fit: cover, frame is aspect × 1
  const offX = (iw - aspect / s) * (f.x / 100);
  const offY = (ih - 1 / s) * (f.y / 100);
  const u0 = aspect * (f.x / 100) * (1 - 1 / f.zoom);
  const v0 = (f.y / 100) * (1 - 1 / f.zoom);
  return { left: (offX + u0 / s) / iw, top: (offY + v0 / s) / ih, width: aspect / (f.zoom * s) / iw, height: 1 / (f.zoom * s) / ih };
}

// The block itself, big enough to work in; drag the picture inside it.
function Frame({ src, aspect, focus, dims, onMove }) {
  const drag = useRef(null);
  const w = Math.round(Math.min(380, 250 * aspect));
  const h = Math.round(w / aspect);

  const down = (e) => {
    if (!dims) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, start: focus };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d || !dims) return;
    // How far the picture can travel inside the frame on each axis (px).
    const s = Math.max(w / dims.w, h / dims.h);
    const spare = (img, frame) => Math.max(img * s - frame, frame * (1 - 1 / d.start.zoom), 1);
    onMove(cleanFocus({ ...d.start, x: d.start.x - ((e.clientX - d.x) / spare(dims.w, w)) * 100, y: d.start.y - ((e.clientY - d.y) / spare(dims.h, h)) * 100 }));
  };
  const up = () => (drag.current = null);

  return (
    <div
      className="dk-frame-box"
      style={{ width: w, height: h }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      title="Drag to choose what shows"
    >
      <img src={src} alt="" draggable="false" style={focusStyle(focus)} />
    </div>
  );
}

// A flat strip of the wall with this project highlighted, on a computer or a phone.
// It sits in a fixed frame (no scrollbar), centred on this project.
function WallPreview({ items, onPhone }) {
  const box = useRef(null);
  const cols = buildColumns(items, (it) => !!it.phone);
  useLayoutEffect(() => {
    const el = box.current;
    const me = el?.querySelector('.is-me');
    if (!me) return;
    const col = me.parentElement;
    el.scrollLeft = col.offsetLeft + col.offsetWidth / 2 - el.clientWidth / 2;
  });
  const H = onPhone ? 170 : 150;
  const gap = onPhone ? 3 : 4;
  return (
    <div ref={box} className={`dk-wall${onPhone ? ' is-phone' : ''}`}>
      <div className="dk-wall-row" style={{ height: H, gap }}>
        {cols.map((col, i) => {
          const { w, top } = columnBox(col.tiles, H, gap, onPhone, i);
          return (
            <div key={i} className="dk-wall-col" style={{ width: w, gap }}>
              {col.tiles.map((t, j) => (
                <div
                  key={j}
                  className={`dk-wall-tile${t.id === ME ? ' is-me' : ''}`}
                  style={j === 0 && col.tiles.length > 1 ? { flex: `0 0 ${top}px` } : { flex: '1 1 0' }}
                >
                  {t.src && <img src={t.src} alt="" draggable="false" style={focusStyle(t.focus)} />}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const NAMES = { wide: '16 : 9', landscape: '4 : 3', square: '1 : 1', portrait: '3 : 4', tall: '9 : 16' };
const ratioText = (r) => {
  const p = SHAPES.find((s) => Math.abs(s.ratio - r) < 0.01);
  if (p) return NAMES[p.id];
  return r >= 1 ? `${r.toFixed(2)} : 1` : `1 : ${(1 / r).toFixed(2)}`;
};

export default function Framer({ src, phone, ratio, solo, focus, wall, onRatio, onSolo, onFocus }) {
  const [dims, setDims] = useState(null); // the screenshot's real size
  const [onPhone, setOnPhone] = useState(false); // wall preview: computer or phone
  const r = cleanRatio(ratio);
  const f = cleanFocus(focus);
  const preset = r ? SHAPES.find((s) => Math.abs(s.ratio - r) < 0.01)?.id || 'custom' : 'auto';
  // The block's shape as it will be: about this on Auto; a full-height block can only get so wide.
  const auto = phone ? (solo ? 0.3 : 0.6) : solo ? 0.56 : 1.12;
  const aspect = r ? (solo ? Math.min(r, SOLO_MAX) : r) : auto;
  const changed = f.x !== DEFAULT_FOCUS.x || f.y !== DEFAULT_FOCUS.y || f.zoom !== DEFAULT_FOCUS.zoom;

  const mapW = dims ? Math.max(40, Math.min(220, Math.round((240 * dims.w) / dims.h))) : 0;
  const box = dims ? visibleBox(dims.w, dims.h, aspect, f) : null;
  const shown = box ? Math.max(1, Math.round(Math.min(1, box.width) * Math.min(1, box.height) * 100)) : 0;

  // The wall with this project (as edited right now) in its place.
  const wallItems = [{ id: ME, title: 'this project', phone, ratio: r, solo, focus: f, src }, ...wall];
  const pickCustom = () => onRatio(preset === 'custom' ? r : cleanRatio(Math.round(aspect * 100) / 100 + 0.07));

  return (
    <div className="dk-field dk-framer">
      <span className="dk-label">How it shows on the wall</span>

      <div className="dk-fgroup">
        <span className="dk-sublabel">Block shape</span>
        <div className="dk-seg dk-seg-grid" role="radiogroup" aria-label="Block shape">
          <button type="button" role="radio" aria-checked={preset === 'auto'} className="dk-seg-b" onClick={() => onRatio(0)}>
            Auto
          </button>
          {SHAPES.map((s) => (
            <button key={s.id} type="button" role="radio" aria-checked={preset === s.id} className="dk-seg-b" onClick={() => onRatio(s.ratio)}>
              {s.label}
            </button>
          ))}
          <button type="button" role="radio" aria-checked={preset === 'custom'} className="dk-seg-b" onClick={pickCustom}>
            Custom
          </button>
        </div>
        {r > 0 && (
          <div className="dk-zoom">
            <label htmlFor="dk-shape">Taller</label>
            <input id="dk-shape" type="range" min={MIN_RATIO} max={MAX_RATIO} step="0.01" value={r} onChange={(e) => onRatio(cleanRatio(e.target.value))} />
            <label htmlFor="dk-shape">Wider</label>
            <span>{ratioText(r)}</span>
          </div>
        )}
        <small className="dk-muted">
          {r
            ? 'This exact shape is kept on computers and phones, whatever sits next to it.'
            : 'Auto: the wall picks the size, so it can change each time it appears. Pick a shape to fix it.'}
        </small>
      </div>

      <div className="dk-fgroup">
        <span className="dk-sublabel">Place on the wall</span>
        <div className="dk-seg dk-seg-grid is-two" role="radiogroup" aria-label="Place on the wall">
          {[
            [false, 'Stacked'],
            [true, 'Full height'],
          ].map(([v, label]) => (
            <button key={label} type="button" role="radio" aria-checked={solo === v} className="dk-seg-b" onClick={() => onSolo(v)}>
              {label}
            </button>
          ))}
        </div>
        <small className="dk-muted">
          {solo
            ? `It gets a whole column to itself, top to bottom.${r > SOLO_MAX ? ' Very wide shapes are trimmed a little at this height.' : ''}`
            : 'It shares a column with one other project, one above the other. Full height gives it a whole column instead.'}
        </small>
      </div>

      <div className="dk-frames">
        <figure className="dk-frame">
          <Frame src={src} aspect={aspect} focus={f} dims={dims} onMove={onFocus} />
          <figcaption>Its block{r ? '' : ' (about this on Auto)'}. Drag the picture to choose what shows.</figcaption>
        </figure>
        {box && (
          <figure className="dk-frame">
            <div className="dk-map" style={{ width: mapW }}>
              <img src={src} alt="" draggable="false" />
              <span className="dk-map-box" style={{ left: `${box.left * 100}%`, top: `${box.top * 100}%`, width: `${box.width * 100}%`, height: `${box.height * 100}%` }} />
            </div>
            <figcaption>
              Whole screenshot
              <br />
              the box shows {shown}% of it
            </figcaption>
          </figure>
        )}
      </div>
      <img className="dk-hide" src={src} alt="" onLoad={(e) => setDims({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} />

      <div className="dk-zoom">
        <label htmlFor="dk-zoom">Zoom</label>
        <input id="dk-zoom" type="range" min="1" max="2.5" step="0.05" value={f.zoom} onChange={(e) => onFocus(cleanFocus({ ...f, zoom: e.target.value }))} />
        <span>{Math.round(f.zoom * 100)}%</span>
        {changed && (
          <button type="button" className="dk-linkbtn" onClick={() => onFocus({ ...DEFAULT_FOCUS })}>
            Reset to top of page
          </button>
        )}
      </div>

      <div className="dk-fgroup">
        <div className="dk-wall-head">
          <span className="dk-sublabel">Your wall</span>
          <div className="dk-seg" role="radiogroup" aria-label="Wall seen on">
            {[
              [false, 'Computer'],
              [true, 'Phone'],
            ].map(([v, label]) => (
              <button key={label} type="button" role="radio" aria-checked={onPhone === v} className="dk-seg-b" onClick={() => setOnPhone(v)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <WallPreview items={wallItems} onPhone={onPhone} />
        <small className="dk-muted">Your wall laid flat, centred on this project (outlined).</small>
      </div>
    </div>
  );
}
