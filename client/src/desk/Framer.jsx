import { useRef, useState } from 'react';
import { DEFAULT_FOCUS, SIZES, cleanFocus, focusStyle, frameAspect } from '../showcase/frame.js';

// "How it shows on the wall": the owner picks the frame size and drags the
// screenshot inside live previews to choose which part shows. The previews use
// the same maths as the wall itself (showcase/frame.js), so they are exact.

const PREVIEW_H = 190; // px, height of each preview frame
const AUTO_PREVIEW = 0.5; // Auto is previewed at the middle of its range

// The part of the image (in 0–1 of its width/height) that a frame shows.
function visibleBox(iw, ih, aspect, f) {
  const fw = aspect; // frame is aspect wide for 1 tall
  const fh = 1;
  const s = Math.max(fw / iw, fh / ih); // object-fit: cover
  const offX = (iw - fw / s) * (f.x / 100);
  const offY = (ih - fh / s) * (f.y / 100);
  const u0 = fw * (f.x / 100) * (1 - 1 / f.zoom);
  const v0 = fh * (f.y / 100) * (1 - 1 / f.zoom);
  return {
    left: (offX + u0 / s) / iw,
    top: (offY + v0 / s) / ih,
    width: fw / (f.zoom * s) / iw,
    height: fh / (f.zoom * s) / ih,
  };
}

function Frame({ src, aspect, focus, dims, label, onMove }) {
  const box = useRef(null);
  const drag = useRef(null);
  const w = Math.round(PREVIEW_H * aspect);

  const down = (e) => {
    if (!dims) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, start: focus };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d || !dims) return;
    // How far the picture can travel inside the frame on each axis (in px).
    const s = Math.max(w / dims.w, PREVIEW_H / dims.h);
    const spare = (img, frame) => Math.max(img * s - frame, frame * (1 - 1 / d.start.zoom), 1);
    const nx = d.start.x - ((e.clientX - d.x) / spare(dims.w, w)) * 100;
    const ny = d.start.y - ((e.clientY - d.y) / spare(dims.h, PREVIEW_H)) * 100;
    onMove(cleanFocus({ ...d.start, x: nx, y: ny }));
  };
  const up = () => (drag.current = null);

  return (
    <figure className="dk-frame">
      <div
        ref={box}
        className="dk-frame-box"
        style={{ width: w, height: PREVIEW_H }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        title="Drag to choose what shows"
      >
        <img src={src} alt="" draggable="false" style={focusStyle(focus)} />
      </div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

export default function Framer({ src, phone, size, focus, onSize, onFocus }) {
  const [dims, setDims] = useState(null); // the screenshot's real size
  const kind = phone ? 'narrow' : 'wide';
  const share = SIZES[size]?.share ?? AUTO_PREVIEW;
  const onComputer = frameAspect(kind, share, false);
  const onPhone = frameAspect(kind, share, true);
  const f = cleanFocus(focus);
  const changed = f.x !== DEFAULT_FOCUS.x || f.y !== DEFAULT_FOCUS.y || f.zoom !== DEFAULT_FOCUS.zoom;

  // The miniature of the whole screenshot, with the parts that show marked.
  const MAP_H = 220;
  const mapW = dims ? Math.max(40, Math.min(200, Math.round((MAP_H * dims.w) / dims.h))) : 0;
  const mapH = dims ? Math.round((mapW * dims.h) / dims.w) : 0;
  const boxes = dims
    ? [
        ['is-desk', visibleBox(dims.w, dims.h, onComputer, f)],
        ['is-phone', visibleBox(dims.w, dims.h, onPhone, f)],
      ]
    : [];
  const pct = (b) => {
    const area = Math.min(1, b.width) * Math.min(1, b.height);
    return Math.max(1, Math.round(area * 100));
  };

  return (
    <div className="dk-field dk-framer">
      <span className="dk-label">How it shows on the wall</span>

      <div className="dk-seg" role="radiogroup" aria-label="Frame size">
        {Object.entries(SIZES).map(([id, s]) => (
          <button key={id} type="button" role="radio" aria-checked={size === id} className="dk-seg-b" onClick={() => onSize(id)}>
            {s.label}
          </button>
        ))}
      </div>
      <small className="dk-muted">{SIZES[size].note}</small>

      <div className="dk-frames">
        <Frame src={src} aspect={onComputer} focus={f} dims={dims} label="Visitors on a computer" onMove={onFocus} />
        <Frame src={src} aspect={onPhone} focus={f} dims={dims} label="Visitors on a phone" onMove={onFocus} />

        {dims && (
          <figure className="dk-frame dk-map-wrap">
            <div className="dk-map" style={{ width: mapW, height: Math.min(mapH, 420) }}>
              <img src={src} alt="" draggable="false" />
              {boxes.map(([cls, b]) => (
                <span
                  key={cls}
                  className={`dk-map-box ${cls}`}
                  style={{ left: `${b.left * 100}%`, top: `${b.top * 100}%`, width: `${b.width * 100}%`, height: `${b.height * 100}%` }}
                />
              ))}
            </div>
            <figcaption>
              Whole screenshot
              <br />
              <span className="dk-key is-desk" /> computer shows {pct(boxes[0][1])}%
              <br />
              <span className="dk-key is-phone" /> phone shows {pct(boxes[1][1])}%
            </figcaption>
          </figure>
        )}
      </div>
      {/* Hidden: reads the screenshot's real size for the maths above. */}
      <img className="dk-hide" src={src} alt="" onLoad={(e) => setDims({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} />

      <small className="dk-muted">{size === 'auto' ? 'Shown at a medium frame. ' : ''}Drag the picture in a frame to choose which part shows.</small>

      <div className="dk-zoom">
        <label htmlFor="dk-zoom">Zoom</label>
        <input
          id="dk-zoom"
          type="range"
          min="1"
          max="2.5"
          step="0.05"
          value={f.zoom}
          onChange={(e) => onFocus(cleanFocus({ ...f, zoom: e.target.value }))}
        />
        <span>{Math.round(f.zoom * 100)}%</span>
        {changed && (
          <button type="button" className="dk-linkbtn" onClick={() => onFocus({ ...DEFAULT_FOCUS })}>
            Reset to top of page
          </button>
        )}
      </div>
    </div>
  );
}
