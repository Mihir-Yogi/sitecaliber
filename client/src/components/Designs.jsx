import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import '../showcase/showcase.css'; // shared section heading styles
import '../designs/designs.css';

gsap.registerPlugin(ScrollTrigger);

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const SHOW = 9;
const src = (im) => im.src || `/api/media/${im.id}`;
const NARROW = '(max-width: 900px)';

// 2 columns on phones and tablets, 3 on wider screens.
function useColumns() {
  const [n, setN] = useState(() => (window.matchMedia(NARROW).matches ? 2 : 3));
  useEffect(() => {
    const mq = window.matchMedia(NARROW);
    const on = () => setN(mq.matches ? 2 : 3);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return n;
}

// Deals designs into columns, each one to the currently shortest column, using
// the picture's own shape. Done here rather than with CSS columns, which
// Safari on iPhone sizes wrongly (leaving a big empty block under the gallery).
// Tries newest-first and tallest-first, keeps the more even result; inside a
// column, designs always stay newest first.
const shapeOf = (d) => {
  const c = d.images[0] || {};
  return (c.width && c.height ? c.height / c.width : 1) + 0.2; // + room for the caption
};

function fill(entries, n) {
  const cols = Array.from({ length: n }, () => ({ h: 0, items: [] }));
  entries.forEach((e) => {
    const col = cols.reduce((a, b) => (b.h < a.h ? b : a));
    col.items.push(e);
    col.h += e.h;
  });
  return { tallest: Math.max(...cols.map((c) => c.h)), cols: cols.map((c) => c.items.sort((a, b) => a.k - b.k)) };
}

function deal(list, n) {
  const entries = list.map((d, k) => ({ d, k, h: shapeOf(d) }));
  const inOrder = fill(entries, n);
  const tallFirst = fill([...entries].sort((a, b) => b.h - a.h), n);
  return (tallFirst.tallest < inOrder.tallest - 0.05 ? tallFirst : inOrder).cols;
}

// The design gallery: real designs added from the desk (posts, cards, posters…).
// Pictures keep their own shape in a column layout; tapping one opens a
// full-screen viewer that steps through every picture. All motion is GSAP.
export default function Designs({ data, items }) {
  const [cat, setCat] = useState('All');
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(null); // index into `slides`
  const root = useRef(null);
  const grid = useRef(null);
  const ncols = useColumns();

  const cats = useMemo(() => {
    const seen = [];
    items.forEach((d) => d.category && !seen.includes(d.category) && seen.push(d.category));
    return seen.length > 1 ? ['All', ...seen] : [];
  }, [items]);

  const filtered = cat === 'All' ? items : items.filter((d) => d.category === cat);
  const shown = all ? filtered : filtered.slice(0, SHOW);

  // Every picture of the visible designs, in order, for the viewer.
  const slides = useMemo(
    () => shown.flatMap((d) => d.images.map((im, i) => ({ ...im, title: d.title, category: d.category, part: i + 1, parts: d.images.length }))),
    [shown]
  );
  const firstSlide = (k) => shown.slice(0, k).reduce((t, d) => t + d.images.length, 0);

  // Heading rises in once.
  useLayoutEffect(() => {
    if (reduced()) return;
    const head = root.current.querySelector('.sc-head');
    const tw = gsap.from(head.children, {
      y: 30, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.08,
      scrollTrigger: { trigger: head, start: 'top 88%', once: true },
    });
    return () => {
      tw.scrollTrigger?.kill();
      tw.revert();
    };
  }, []);

  // Tiles rise in as they scroll into view (again after a filter change).
  useLayoutEffect(() => {
    if (reduced() || !grid.current) return;
    const tiles = grid.current.querySelectorAll('.dg-item');
    gsap.set(tiles, { y: 28, autoAlpha: 0 });
    const triggers = ScrollTrigger.batch(tiles, {
      start: 'top 92%',
      once: true,
      onEnter: (els) => gsap.to(els, { y: 0, autoAlpha: 1, duration: 0.8, ease: 'expo.out', stagger: 0.06, overwrite: true }),
    });
    ScrollTrigger.refresh();
    return () => {
      triggers.forEach((t) => t.kill());
      gsap.set(tiles, { clearProps: 'transform,opacity,visibility' });
    };
  }, [cat, all, items, ncols]);

  return (
    <section className="dg" id="designs" ref={root} aria-labelledby="designs-title">
      <header className="sc-head">
        <p className="sc-tag">{data.tagline}</p>
        <h2 id="designs-title">
          {data.headline.before} <em>{data.headline.accent}</em> {data.headline.after}
        </h2>
        <p className="sc-sub">{data.subline}</p>
      </header>

      {cats.length > 0 && (
        <div className="dg-cats" role="tablist" aria-label="Kind of design">
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={cat === c}
              className="dg-cat"
              onClick={() => {
                setCat(c);
                setAll(false);
              }}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      <div className="dg-grid" ref={grid} style={{ '--cols': ncols }}>
        {deal(shown, ncols).map((col, c) => (
        <ul className="dg-col" key={c}>
        {col.map(({ d, k }) => {
          const cover = d.images[0];
          return (
            <li key={d.id} className="dg-item">
              <button type="button" className="dg-open" onClick={() => setOpen(firstSlide(k))} aria-label={`View ${d.title}${d.images.length > 1 ? `, ${d.images.length} images` : ''}`}>
                <span className="dg-frame" style={cover.width && cover.height ? { aspectRatio: `${cover.width} / ${cover.height}` } : undefined}>
                  <img src={src(cover)} alt={d.title} loading="lazy" decoding="async" width={cover.width || undefined} height={cover.height || undefined} />
                  {d.images.length > 1 && (
                    <span className="dg-badge" aria-hidden="true">
                      <svg viewBox="0 0 16 16" width="11" height="11">
                        <rect x="4.5" y="1.5" width="10" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
                        <path d="M1.5 4.5v8a2 2 0 0 0 2 2h8" fill="none" stroke="currentColor" strokeWidth="1.4" />
                      </svg>
                      {d.images.length}
                    </span>
                  )}
                </span>
              </button>
              <p className="dg-cap">
                <b>{d.title}</b>
                {d.category && <span>{d.category}</span>}
              </p>
            </li>
          );
        })}
        </ul>
        ))}
      </div>

      {!all && filtered.length > SHOW && (
        <div className="dg-more-row">
          <button type="button" className="dg-more" onClick={() => setAll(true)}>
            {data.more} <span>{filtered.length - SHOW}</span>
          </button>
        </div>
      )}

      {open !== null && slides[open] && <Viewer slides={slides} start={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

function Viewer({ slides, start, onClose }) {
  const [i, setI] = useState(start);
  const box = useRef(null);
  const img = useRef(null);
  const closeBtn = useRef(null);
  const swipe = useRef(null);
  const s = slides[i];
  const many = slides.length > 1;

  const go = (d) => many && setI((v) => (v + d + slides.length) % slides.length);

  const close = () => {
    if (reduced()) return onClose();
    gsap.to(box.current, { autoAlpha: 0, duration: 0.25, ease: 'power2.in', onComplete: onClose });
  };

  useLayoutEffect(() => {
    const prev = document.activeElement;
    document.documentElement.classList.add('dg-locked');
    closeBtn.current?.focus();
    if (!reduced()) gsap.fromTo(box.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: 'power2.out' });
    return () => {
      document.documentElement.classList.remove('dg-locked');
      prev?.focus?.();
    };
  }, []);

  // Each new picture eases in.
  useLayoutEffect(() => {
    if (reduced() || !img.current) return;
    gsap.fromTo(img.current, { autoAlpha: 0, scale: 0.97 }, { autoAlpha: 1, scale: 1, duration: 0.45, ease: 'expo.out' });
  }, [i]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div
      className="dg-view"
      ref={box}
      role="dialog"
      aria-modal="true"
      aria-label={s.title}
      onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY })}
      onPointerUp={(e) => {
        const st = swipe.current;
        swipe.current = null;
        if (!st) return;
        const dx = e.clientX - st.x;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - st.y)) go(dx < 0 ? 1 : -1);
      }}
    >
      <div className="dg-view-top">
        <p>
          <b>{s.title}</b>
          {s.category && <span> · {s.category}</span>}
          {s.parts > 1 && (
            <span className="dg-part">
              {' '}
              {s.part} / {s.parts}
            </span>
          )}
        </p>
        <button type="button" ref={closeBtn} className="dg-x" onClick={close} aria-label="Close">
          <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="dg-stage" onClick={(e) => e.target === e.currentTarget && close()}>
        <img ref={img} key={s.id} src={src(s)} alt={s.parts > 1 ? `${s.title}, image ${s.part} of ${s.parts}` : s.title} draggable="false" />
      </div>

      {many && (
        <>
          <button type="button" className="dg-nav is-prev" onClick={() => go(-1)} aria-label="Previous image">
            <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
              <path d="M10 3.5L5.5 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" className="dg-nav is-next" onClick={() => go(1)} aria-label="Next image">
            <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
              <path d="M6 3.5L10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <p className="dg-count" aria-live="polite">
            {i + 1} / {slides.length}
          </p>
        </>
      )}
    </div>
  );
}
