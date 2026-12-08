import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';

// Small shared pieces for the desk.

export const STATUS = { new: 'New', talking: 'Talking', won: 'Won', lost: 'Lost' };
// Skip motion if the visitor asked for less, or the page opened in a tab that
// isn't on screen (its animation clock is paused, nobody would see it anyway).
export const reduced = () => document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Fade-ins hide things first. If the tab goes off screen mid-fade the animation
// clock pauses, which could leave the page faded out; this timer finishes the
// fade regardless. Returns the cleanup that cancels it.
export function settle(...tweens) {
  const t = setTimeout(() => tweens.forEach((tw) => tw.progress(1)), 1500);
  return () => clearTimeout(t);
}
export const rupees = (n) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`;
export const num = (n) => Math.round(n || 0).toLocaleString('en-IN');

export const when = (d, withYear = true) => {
  const t = new Date(d);
  return Number.isNaN(+t) ? '' : t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) });
};

export function ago(d) {
  const s = (Date.now() - new Date(d)) / 1000;
  if (!Number.isFinite(s)) return '';
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 2 * 86400) return 'yesterday';
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} days ago`;
  return when(d, new Date(d).getFullYear() !== new Date().getFullYear());
}

// "2026-12-07" -> "Mon 7 Dec"
export const dayLabel = (key, opts = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(`${key}T12:00:00+05:30`).toLocaleDateString('en-IN', opts);

export const Stars = ({ value, size }) => (
  <span className="dk-stars" role="img" aria-label={`${value} out of 5 stars`} style={size ? { fontSize: size } : undefined}>
    {[1, 2, 3, 4, 5].map((n) => (
      <svg key={n} viewBox="0 0 20 20" width="1em" height="1em" aria-hidden="true" className={n <= Math.round(value) ? 'is-on' : ''}>
        <path d="M10 1.8l2.47 5.2 5.7.7-4.2 3.94 1.08 5.64L10 14.5l-5.05 2.78 1.08-5.64L1.83 7.7l5.7-.7L10 1.8z" />
      </svg>
    ))}
  </span>
);

// Up / down against the previous period, with an arrow and words (never colour alone).
export function Change({ value, period = 'last week' }) {
  if (value === null || value === undefined) return <span className="dk-chg">no data for {period} yet</span>;
  const dir = value > 0 ? 'up' : value < 0 ? 'down' : 'flat';
  return (
    <span className={`dk-chg is-${dir}`}>
      <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
        {dir === 'flat' ? <path d="M2 6h8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /> : <path d={dir === 'up' ? 'M6 10V2M2.5 5.5L6 2l3.5 3.5' : 'M6 2v8M2.5 6.5L6 10l3.5-3.5'} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />}
      </svg>
      {dir === 'flat' ? 'same as' : `${Math.abs(value)}% ${dir} on`} {period}
    </span>
  );
}

// Rows rise in once when a page opens.
export function useRise(ref, deps = []) {
  useLayoutEffect(() => {
    if (reduced() || !ref.current) return;
    const els = ref.current.querySelectorAll('[data-rise]');
    // clearProps: a leftover transform would trap the phone's full-screen enquiry sheet.
    const tw = gsap.from(els, { y: 18, autoAlpha: 0, duration: 0.7, ease: 'expo.out', stagger: 0.05, clearProps: 'transform,opacity,visibility' });
    const stop = settle(tw);
    return () => {
      stop();
      tw.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

// One series of daily bars (single colour, so no legend; the heading names it).
// Hover or focus a bar for its exact number; the table toggle shows every value.
export function DayBars({ series, field, label, height = 180 }) {
  const [hover, setHover] = useState(null);
  const [table, setTable] = useState(false);
  const wrap = useRef(null);
  const max = Math.max(1, ...series.map((d) => d[field]));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);
  const many = series.length > 31;
  const labelEvery = series.length <= 7 ? 1 : series.length <= 31 ? 5 : 15;

  useLayoutEffect(() => {
    if (reduced() || !wrap.current) return;
    const bars = wrap.current.querySelectorAll('.dk-bar i');
    const tw = gsap.from(bars, { scaleY: 0, transformOrigin: '50% 100%', duration: 0.7, ease: 'power3.out', stagger: { amount: 0.25 } });
    return () => tw.revert();
  }, [series, field]);

  const h = hover !== null ? series[hover] : null;

  return (
    <figure className="dk-chart">
      <div className="dk-chart-top">
        <figcaption>{label}</figcaption>
        <button type="button" className="dk-link dk-small" onClick={() => setTable((v) => !v)} aria-pressed={table}>
          {table ? 'Show chart' : 'Show as table'}
        </button>
      </div>
      {table ? (
        <div className="dk-tablewrap">
          <table className="dk-table">
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">{label}</th>
              </tr>
            </thead>
            <tbody>
              {[...series].reverse().map((d) => (
                <tr key={d.day}>
                  <td>{dayLabel(d.day)}</td>
                  <td>{num(d[field])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="dk-plot" style={{ height }} ref={wrap} onMouseLeave={() => setHover(null)}>
          <div className="dk-grid" aria-hidden="true">
            {ticks.map((t) => (
              <span key={t} style={{ bottom: `${(t / top) * 100}%` }}>
                <b>{num(t)}</b>
              </span>
            ))}
          </div>
          <div className={`dk-bars${many ? ' is-dense' : ''}`} role="list" aria-label={label}>
            {series.map((d, i) => (
              <button
                key={d.day}
                type="button"
                role="listitem"
                className={`dk-bar${hover === i ? ' is-hot' : ''}`}
                aria-label={`${dayLabel(d.day)}: ${num(d[field])}`}
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
              >
                <i style={{ height: `${(d[field] / top) * 100}%` }} />
                {i % labelEvery === (series.length - 1) % labelEvery && (
                  <small aria-hidden="true">{dayLabel(d.day, series.length <= 7 ? { weekday: 'short' } : { day: 'numeric', month: 'short' })}</small>
                )}
              </button>
            ))}
          </div>
          {h && (
            <div className="dk-tip" role="status" style={tipPlace(hover, series.length)}>
              <b>{num(h[field])}</b>
              <span>{dayLabel(h.day)}</span>
            </div>
          )}
        </div>
      )}
    </figure>
  );
}

// Centre the tooltip on its bar, but keep it inside the chart near the edges.
function tipPlace(i, n) {
  const pct = ((i + 0.5) / n) * 100;
  const shift = pct < 15 ? 0 : pct > 85 ? 100 : 50;
  return { left: `${pct}%`, transform: `translateX(-${shift}%)` };
}

function niceStep(max) {
  const raw = max / 4;
  const p = 10 ** Math.floor(Math.log10(raw || 1));
  const m = raw / p;
  return Math.max(1, (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p);
}

// A ranked list with a thin bar showing each share (labels always visible).
export function BarList({ rows, empty = 'Nothing yet.' }) {
  const total = rows.reduce((t, r) => t + r.n, 0);
  if (!total) return <p className="dk-muted">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.n));
  return (
    <ul className="dk-blist">
      {rows.map((r) => (
        <li key={r.name}>
          <span className="dk-blist-name">{r.name}</span>
          <span className="dk-blist-n">
            {num(r.n)} <small>{Math.round((r.n / total) * 100)}%</small>
          </span>
          <span className="dk-blist-bar" aria-hidden="true">
            <i style={{ width: `${(r.n / max) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export const Empty = ({ title, children }) => (
  <div className="dk-empty">
    <p className="dk-empty-t">{title}</p>
    {children && <p>{children}</p>}
  </div>
);
