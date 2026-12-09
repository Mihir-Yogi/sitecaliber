import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Observer } from 'gsap/Observer';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Screen, { isPhone } from '../showcase/Screen.jsx';
import { buildColumns, columnBox } from '../showcase/frame.js';
import '../showcase/showcase.css';

gsap.registerPlugin(Observer, ScrollTrigger);

const COPIES = 2; // the columns repeat so the curved wall never shows a gap
// A column is a flat panel turned to face the viewer. Wide ones (a full-height
// or wide-shaped project) are cut into strips no wider than this share of the
// wall's height, each turned on its own, so they bend with the curve too.
const STRIP = 0.3;
const tilesOf = (col) => col.tiles.map((t) => ({ phone: isPhone(t), ratio: t.ratio }));
const stripsOf = (col) => {
  const rel = columnBox(tilesOf(col), 1000, 0, false).w / 1000; // width for its height
  return rel <= 0.7 ? 1 : Math.ceil(rel / STRIP); // usual columns stay whole
};
const AUTO_SPEED = 34; // px per second, right to left

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// A dense wall of website screens bent around the viewer like the inside of a
// cylinder. Columns of stacked sites drift right to left, can be dragged or
// flicked (with inertia), slow down under the cursor and get a push from page
// scrolling. Clicking a screen with a live link opens that site. All motion runs on GSAP.
export default function Showcase({ items, work }) {
  const section = useRef(null);
  const head = useRef(null);
  const stage = useRef(null);
  const moved = useRef(0); // how far the current press has dragged, to tell clicks from drags
  // A project cut into strips shows its hover label once, in its first strip
  // (where the label sits), whichever strip the pointer is over.
  const hoverStrips = (e, on) => {
    const tile = e.target.closest('.sc-tile');
    if (!tile) return;
    const t = [...tile.parentElement.children].indexOf(tile);
    const first = stage.current.querySelector(`.sc-col[data-g="${e.currentTarget.dataset.g}"][data-strip="0"]`);
    first?.querySelectorAll('.sc-tile')[t]?.classList.toggle('is-hover', on);
  };
  const itemsKey = items.map((it) => `${it.title}|${it.image || it.mock}|${it.phone ? 1 : 0}|${it.url || ''}|${it.ratio || 0}|${it.solo ? 1 : 0}`).join('~');
  // Each column is one wide (computer) or narrow (phone) slot holding one or two
  // projects; frame.js keeps every project's own frame shape (see columnBox).
  const cols = buildColumns(items, isPhone);
  const colsRef = useRef(cols);
  colsRef.current = cols;
  const panels = Array.from({ length: COPIES }, (_, c) =>
    cols.flatMap((col, i) => {
      const n = stripsOf(col);
      return Array.from({ length: n }, (_, j) => ({ col, i, j, n, key: `${c}-${i}-${j}` }));
    })
  ).flat();

  useEffect(() => {
    const st = stage.current;
    const els = [...st.querySelectorAll('.sc-col')];
    // offset never resets, so the wall always carries on from where it stopped.
    // run eases 0 -> 1 when the wall comes into view; slow drops under the cursor.
    const state = { offset: 0, vel: 0, run: 0, slow: 1, dragging: false };
    let R = 1;
    let L = 1;
    let pos = []; // arc position (px) of each column's centre

    function layout() {
      const W = st.clientWidth;
      const phone = W < 700;
      const h = phone ? Math.min(440, W * 1.0) : Math.max(360, Math.min(520, W * 0.34));
      const gap = phone ? 6 : 10;
      R = W * (phone ? 0.85 : 0.6);
      const P = R * (phone ? 2.2 : 1.45);
      st.style.perspective = `${P}px`;
      // Columns hang from a straight top line (the perspective origin sits on it),
      // so the nearer side columns only grow downwards: flat top, curved bottom.
      // The stage is as tall as the biggest column that reaches the screen edge.
      let edge = 1;
      for (let a = 0; a < 1.3; a += 0.01) {
        const z = R * (1 - Math.cos(a));
        const k = P / (P - z);
        if (R * Math.sin(a) * k >= W / 2 + h * 0.5) break;
        edge = k;
      }
      // Cut the bottom along the cylinder's true curve, a little above the
      // columns' ends, so it reads as one clean arc instead of flat steps.
      const cut = h * (phone ? 0.95 : 0.955);
      const H = Math.ceil(cut * edge) + 2;
      st.style.height = `${H}px`;
      const pts = [];
      for (let a = -1.3; a <= 1.3001; a += 0.01) {
        const k = P / (P - R * (1 - Math.cos(a)));
        pts.push(`${(W / 2 + R * Math.sin(a) * k).toFixed(1)},${(cut * k).toFixed(1)}`);
      }
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${H}' preserveAspectRatio='none'><path d='M${-W},0H${2 * W}V${H}L${pts.reverse().join('L')}L${-W},${H}Z'/></svg>`;
      const mask = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
      st.style.webkitMaskImage = mask;
      st.style.maskImage = mask;
      // Tuck the line under the wall up into the curve's dip.
      const dip = cut * (edge - 1);
      section.current.style.setProperty('--dip', `${Math.round(dip)}px`);
      let s = 0;
      const list = colsRef.current;
      pos = els.map((el) => {
        const i = +el.dataset.col;
        const j = +el.dataset.strip;
        const n = +el.dataset.strips;
        const { w, top } = columnBox(tilesOf(list[i]), h, gap, phone, i);
        const sw = w / n; // one strip's width
        // Strips overlap by a hair so no seam shows where they meet at an angle.
        el.style.width = `${n > 1 ? sw + 1 : w}px`;
        el.style.height = `${h}px`;
        el.style.setProperty('--top', `${top}px`);
        el.style.setProperty('--w', `${w}px`);
        el.style.setProperty('--gap', `${gap}px`);
        el.firstChild.style.width = `${w}px`;
        el.firstChild.style.transform = j ? `translateX(${-j * sw}px)` : '';
        const p = s + j * sw + sw / 2;
        if (j === n - 1) s += w + gap;
        return p;
      });
      L = s || 1; // no columns yet (projects still loading)
    }

    const wrap = (v) => gsap.utils.wrap(-L / 2, L / 2, v);

    function render() {
      els.forEach((el, k) => {
        const p = wrap(pos[k] - state.offset);
        const a = p / R; // radians around the cylinder
        if (Math.abs(a) > 1.3) {
          el.style.visibility = 'hidden';
          return;
        }
        el.style.visibility = 'visible';
        el.style.transform = `translateX(-50%) translateZ(${R}px) rotateY(${-a}rad) translateZ(${-R}px)`;
      });
    }

    function tick(_time, deltaMs) {
      const dt = Math.min(deltaMs / 1000, 0.05);
      if (!state.dragging) {
        const speed = reduced() ? 0 : AUTO_SPEED * state.run * state.slow;
        state.offset += (speed + state.vel) * dt;
        state.vel *= Math.pow(0.94, dt * 60);
      }
      render();
    }

    layout();
    render();

    const drag = Observer.create({
      target: st,
      type: 'pointer,touch',
      dragMinimum: 3,
      lockAxis: true,
      // A touch only becomes a drag once the finger moves sideways, so
      // scrolling the page over the wall on a phone keeps it moving.
      onPress: () => {
        moved.current = 0;
      },
      onDrag: (self) => {
        if (!state.dragging) {
          if (self.axis !== 'x') return;
          state.dragging = true;
          state.vel = 0;
          st.classList.add('grabbing');
        }
        moved.current += Math.abs(self.deltaX);
        state.offset -= self.deltaX * 1.1;
      },
      onRelease: (self) => {
        if (!state.dragging) return;
        state.dragging = false;
        state.vel = gsap.utils.clamp(-2400, 2400, -self.velocityX * 1.1);
        st.classList.remove('grabbing');
      },
      // Slow down under a mouse only; on touch a hover is just a scroll.
      onHover: (self) =>
        self.event.pointerType === 'mouse' &&
        gsap.to(state, { slow: 0.25, duration: 0.8, ease: 'power2.out', overwrite: 'auto' }),
      onHoverEnd: () => gsap.to(state, { slow: 1, duration: 1.2, ease: 'power2.out', overwrite: 'auto' }),
    });

    let running = false; // ticker attached
    let visible = false; // wall on screen

    // Scrolling the page gives the wall a push in the same direction, in
    // proportion to how fast the page moves (never more than about 7x its own
    // drift). The push eases towards that speed rather than piling up, then
    // fades out through the inertia in tick(), so a hard swipe on a phone
    // can't fling it.
    const push = ScrollTrigger.create({
      trigger: section.current,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => {
        if (!visible || state.dragging || reduced()) return;
        const target = gsap.utils.clamp(-240, 240, self.getVelocity() * 0.08);
        state.vel += (target - state.vel) * 0.25;
      },
    });

    const fade = gsap.fromTo(
      st,
      { autoAlpha: 0 },
      { autoAlpha: 1, duration: reduced() ? 0 : 1, scrollTrigger: { trigger: section.current, start: 'top 85%', once: true } }
    );

    // Move only while the wall is in view. Coming into view it picks up from
    // where it stopped and eases up to speed; leaving, it eases to a stop and
    // waits. Each change cancels the other's easing outright, and the motor is
    // only switched off if the wall is still out of view when the stop ends,
    // so quick scrolling up and down can never leave it frozen on screen.
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        gsap.killTweensOf(state, 'run,vel');
        if (visible) {
          if (!running) gsap.ticker.add(tick);
          running = true;
          gsap.to(state, { run: 1, duration: 1.6, ease: 'power2.inOut' });
        } else if (running) {
          gsap.to(state, {
            run: 0,
            vel: 0,
            duration: 0.8,
            ease: 'power2.out',
            onComplete: () => {
              if (visible) return;
              running = false;
              gsap.ticker.remove(tick);
            },
          });
        }
      },
      { threshold: 0.3 }
    );
    io.observe(st);

    const ro = new ResizeObserver(() => {
      layout();
      render();
    });
    ro.observe(st);

    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
      ro.disconnect();
      drag.kill();
      push.kill();
      gsap.killTweensOf(state);
      fade.scrollTrigger?.kill();
      fade.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey]);

  // The heading lines rise in as the section arrives. Kept apart from the wall
  // above, so the heading doesn't replay when the project list arrives.
  useEffect(() => {
    if (reduced() || !head.current) return;
    const headIn = gsap.from(head.current.children, {
      y: 30,
      autoAlpha: 0,
      duration: 1,
      ease: 'expo.out',
      stagger: 0.08,
      scrollTrigger: { trigger: head.current, start: 'top 88%', once: true },
    });
    return () => {
      headIn.scrollTrigger?.kill();
      headIn.revert();
    };
  }, []);

  return (
    <section className="sc" id="work" ref={section} aria-labelledby="work-title">
      {work && (
        <header className="sc-head" ref={head}>
          <p className="sc-tag">{work.tagline}</p>
          <h2 id="work-title">
            {work.headline.before} <em>{work.headline.accent}</em> {work.headline.after}
          </h2>
          <p className="sc-sub">{work.subline}</p>
        </header>
      )}

      <div className="sc-stage" ref={stage}>
        {/* Clear, see-through blur that builds up towards each side (no colour wash). */}
        {['is-left', 'is-right'].map((side) => (
          <div key={side} className={`sc-edge ${side}`} aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
        ))}
        {panels.map(({ col, i, j, n, key }) => (
          <div
            key={key}
            className={`sc-col is-${col.kind}`}
            data-kind={col.kind}
            data-col={i}
            data-strip={j}
            data-strips={n}
            data-g={key.replace(/-\d+$/, '')}
            aria-hidden="true"
            onPointerOver={n > 1 ? (e) => hoverStrips(e, true) : undefined}
            onPointerOut={n > 1 ? (e) => hoverStrips(e, false) : undefined}
          >
            <div className="sc-in">
            {col.tiles.map((item, t) => (
              <div
                key={t}
                className={`sc-tile${item.url ? ' has-link' : ''}`}
                data-label={`${item.concept ? 'Concept · ' : ''}${item.title} — ${item.category}${item.url ? ' ↗' : ''}`}
                onClick={() => item.url && moved.current < 6 && window.open(item.url, '_blank', 'noopener')}
              >
                <Screen item={item} />
              </div>
            ))}
            </div>
          </div>
        ))}
      </div>

      <p className="sc-hint">Drag to explore</p>
    </section>
  );
}
