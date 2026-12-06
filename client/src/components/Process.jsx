import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { glideTo } from '../motion/scroll.js';
import '../showcase/showcase.css'; // shared section heading styles
import '../process/stepper.css';
import { Scene, Tick } from '../process/Scenes.jsx';

gsap.registerPlugin(ScrollTrigger);

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Big screens: the section pins and scrolling walks through the steps.
const PIN = '(min-width: 900px) and (min-height: 700px)';
const pad = (n) => String(n).padStart(2, '0');

const Chev = ({ className }) => (
  <svg className={className} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Plays a step's text blocks (.jr-in) and picture pieces (a-up / a-pop / a-grow) into place.
function playIn(el, dir = 1) {
  const tl = gsap.timeline();
  tl.from(el.querySelectorAll('.jr-in'), { y: 18 * dir, autoAlpha: 0, duration: 0.55, ease: 'power3.out', stagger: 0.05 });
  tl.from(el.querySelectorAll('.a-up, .a-pop, .a-grow'), {
    autoAlpha: 0,
    y: (k, e) => (e.classList.contains('a-up') ? 12 : 0),
    scale: (k, e) => (e.classList.contains('a-pop') ? 0.4 : 1),
    scaleX: (k, e) => (e.classList.contains('a-grow') ? 0 : 1),
    transformOrigin: (k, e) => (e.classList.contains('a-grow') ? '0% 50%' : '50% 50%'),
    duration: 0.6, ease: 'back.out(1.8)', stagger: 0.06,
  }, 0.1);
  return tl;
}

const Who = ({ x }) => (
  <div className="jr-who jr-in">
    <p><b className="is-you">You</b><span>{x.you}</span></p>
    <p><b className="is-we">We</b><span>{x.we}</span></p>
  </div>
);

const Get = ({ x, last }) => (
  <div className="jr-get jr-in">
    <p className="jr-gt">{last ? 'What you receive' : 'What you get'}</p>
    <ul>
      {x.details.map((d) => (
        <li key={d}><Tick /><span>{d}</span></li>
      ))}
    </ul>
  </div>
);

// How it works: the project journey in six steps.
// Big screens: a numbered list beside one panel; the section holds still
// while scrolling walks through the steps.
// Phones: the same steps as a numbered list that opens one step at a time,
// read top to bottom, with the next step right below.
export default function Process({ data }) {
  const steps = data.steps || [];
  const n = steps.length;
  const [active, setActive] = useState(0); // big screens
  const [open, setOpen] = useState(0); // phones
  const root = useRef(null);
  const stage = useRef(null);
  const panel = useRef(null);
  const fill = useRef(null);
  const acc = useRef(null);
  const st = useRef(null); // the pinned ScrollTrigger, when pinned
  const prev = useRef(0);

  // Big screens: pin the stage; scroll progress picks the step.
  useEffect(() => {
    if (n < 2) return;
    const mm = gsap.matchMedia();
    mm.add(PIN, () => {
      if (reduced()) return;
      st.current = ScrollTrigger.create({
        trigger: stage.current,
        start: 'center center',
        end: () => `+=${(n - 1) * window.innerHeight * 0.55}`,
        pin: true,
        anticipatePin: 1,
        snap: { snapTo: 1 / (n - 1), duration: { min: 0.2, max: 0.5 }, ease: 'power2.inOut', delay: 0.05 },
        onUpdate: (self) => {
          gsap.set(fill.current, { scaleY: self.progress });
          setActive(Math.round(self.progress * (n - 1)));
        },
      });
      return () => { st.current = null; };
    });
    return () => mm.revert();
  }, [n]);

  // Big screens: go to a step (scroll to its place when pinned).
  const go = (i) => {
    const k = Math.max(0, Math.min(n - 1, i));
    const t = st.current;
    if (t) glideTo(t.start + ((t.end - t.start) * k) / (n - 1));
    else setActive(k);
  };

  // Big screens: each change of step plays the panel in.
  useLayoutEffect(() => {
    const dir = active >= prev.current ? 1 : -1;
    const first = prev.current === active;
    prev.current = active;
    if (!st.current) gsap.to(fill.current, { scaleY: n > 1 ? active / (n - 1) : 1, duration: 0.5, ease: 'power3.out' });
    if (reduced() || first) return;
    const tl = playIn(panel.current.querySelector(`.jr-slide[data-i="${active}"]`), dir);
    return () => tl.progress(1).kill();
  }, [active, n]);

  // Phones: only the open step's body has height.
  useLayoutEffect(() => {
    acc.current?.querySelectorAll('.acc-body').forEach((b, k) => gsap.set(b, { height: k === 0 ? 'auto' : 0 }));
  }, []);

  // Phones: open a step (closing the one before), then bring it into view.
  const toggle = (i) => {
    const items = acc.current.querySelectorAll('.acc-item');
    const next = open === i ? -1 : i;
    const d = reduced() ? 0 : 0.5;
    items.forEach((it, k) => {
      const body = it.querySelector('.acc-body');
      if (k === next) gsap.fromTo(body, { height: body.offsetHeight }, { height: 'auto', duration: d, ease: 'power3.inOut', overwrite: true });
      else if (k === open) gsap.to(body, { height: 0, duration: d, ease: 'power3.inOut', overwrite: true });
    });
    setOpen(next);
    if (next < 0) return;
    const it = items[next];
    if (d) playIn(it.querySelector('.acc-inner'));
    gsap.delayedCall(d, () => {
      const top = it.getBoundingClientRect().top;
      if (top < 12 || top > window.innerHeight * 0.55) {
        glideTo(window.scrollY + top - 16);
      }
    });
  };

  // Arrival of the whole section.
  useEffect(() => {
    if (reduced()) return;
    const ctx = gsap.context(() => {
      gsap.from('.sc-head > *', {
        y: 30, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.08,
        scrollTrigger: { trigger: '.sc-head', start: 'top 88%', once: true },
      });
      gsap.from(['.jr-index', '.jr-panel'], {
        y: 40, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: 0.1,
        scrollTrigger: { trigger: '.jr-stage', start: 'top 85%', once: true },
      });
      gsap.from('.acc-item', {
        y: 24, autoAlpha: 0, duration: 0.9, ease: 'expo.out', stagger: 0.07,
        scrollTrigger: { trigger: '.jr-acc', start: 'top 88%', once: true },
      });
      gsap.from('.pr-end', {
        y: 30, autoAlpha: 0, duration: 1, ease: 'expo.out',
        scrollTrigger: { trigger: '.pr-end', start: 'top 90%', once: true },
      });
    }, root.current);
    return () => ctx.revert();
  }, []);

  if (!n) return null;

  return (
    <section className="pr" id="process" ref={root} aria-labelledby="process-title">
      <header className="sc-head">
        <p className="sc-tag">{data.tagline}</p>
        <h2 id="process-title">
          {data.headline.before} <em>{data.headline.accent}</em> {data.headline.after}
        </h2>
        <p className="sc-sub">{data.subline}</p>
      </header>

      {/* ---------- Big screens ---------- */}
      <div className="jr-stage" ref={stage}>
        <nav className="jr-index" aria-label="Steps">
          <span className="jr-rail" aria-hidden="true"><i ref={fill} /></span>
          {steps.map((x, i) => (
            <button
              key={x.title}
              type="button"
              className={`jr-idx${i === active ? ' is-on' : ''}${i < active ? ' is-done' : ''}`}
              aria-current={i === active ? 'step' : undefined}
              onClick={() => go(i)}
            >
              <span className="jr-mark" aria-hidden="true" />
              <span className="jr-n">{pad(i + 1)}</span>
              <span className="jr-t">{x.title}</span>
            </button>
          ))}
        </nav>

        <article className="jr-panel" ref={panel} aria-live="polite">
          {/* Every step sits in the same spot, so the panel keeps one height. */}
          <div className="jr-slides">
            {steps.map((x, i) => (
              <div key={x.title} className={`jr-slide${i === active ? ' is-on' : ''}`} data-i={i} aria-hidden={i !== active}>
                <div className="jr-scene jr-in" aria-hidden="true">
                  <Scene i={i} />
                </div>
                <div className="jr-meta jr-in">
                  <span className="jr-count">Step {pad(i + 1)} <span>/ {pad(n)}</span></span>
                  {x.key && <span className="jr-key">{x.key}</span>}
                </div>
                <h3 className="jr-title jr-in">{x.title}</h3>
                <p className="jr-text jr-in">{x.text}</p>
                <Who x={x} />
                <Get x={x} last={i === n - 1} />
              </div>
            ))}
          </div>
        </article>
      </div>

      {/* ---------- Phones ---------- */}
      <ol className="jr-acc" ref={acc}>
        {steps.map((x, i) => (
          <li key={x.title} className={`acc-item${i === open ? ' is-open' : ''}${i <= open ? ' is-done' : ''}`}>
            <button type="button" className="acc-head" aria-expanded={i === open} aria-controls={`acc-${i}`} onClick={() => toggle(i)}>
              <span className="acc-num">{pad(i + 1)}</span>
              <span className="acc-title">
                {x.title}
                {x.key && <small>{x.key}</small>}
              </span>
              <Chev className="acc-chev" />
            </button>
            <div className="acc-body" id={`acc-${i}`} role="region" aria-label={x.title}>
              <div className="acc-inner">
                <p className="acc-text jr-in">{x.text}</p>
                <div className="jr-scene jr-in" aria-hidden="true">
                  <Scene i={i} />
                </div>
                <Who x={x} />
                <Get x={x} last={i === n - 1} />
                {i < n - 1 ? (
                  <button type="button" className="acc-next jr-in" onClick={() => toggle(i + 1)}>
                    Next: {steps[i + 1].title}
                    <Chev />
                  </button>
                ) : (
                  <a className="acc-next jr-in" href="#services">
                    See the plans
                    <Chev />
                  </a>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>

      {data.closing && (
        <div className="pr-end">
          <p>
            {data.closing.before} <em>{data.closing.accent}</em> {data.closing.after}
          </p>
          <a href="#services" className="pr-next">
            See the plans
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M8 3v10M4 9l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>
      )}
    </section>
  );
}
