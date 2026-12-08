import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { glideTo } from '../motion/scroll.js';
import '../footer/footer.css';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const digits = (s = '') => s.replace(/\D/g, '');

const Arrow = ({ up }) => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    {up ? (
      <path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <path d="M4 12L12 4M6 4h6v6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    )}
  </svg>
);

// Plays a paused timeline the first time `el` scrolls into view (a live
// in-view check, so it never fires early while the page above loads). If the
// page opens below it, it just shows finished.
function onFirstView(el, tl, margin = '-12%') {
  const io = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) tl.play();
      else if (e.boundingClientRect.top < 0) tl.progress(1);
      else return;
      io.disconnect();
    },
    { rootMargin: `0px 0px ${margin} 0px` }
  );
  io.observe(el);
  return () => io.disconnect();
}

// The site footer: a closing call to action, the section links, contact
// details and a large wordmark that rises in letter by letter.
export default function Footer({ data, brand = 'SITECALIBER', contact = {} }) {
  const root = useRef(null);
  const wa = digits(contact.whatsapp);
  const tel = digits(contact.phone);
  const waHref = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(contact.message || '')}` : null;
  const year = new Date().getFullYear();

  useEffect(() => {
    if (reduced()) return;
    const el = root.current;
    const offs = [];
    const ctx = gsap.context(() => {
      const top = gsap.timeline({ paused: true });
      top.from('.ft-cta-in > *', { y: 40, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: 0.09 })
        .fromTo('.ft-rule', { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'expo.inOut' }, 0.3)
        .from('.ft-col', { y: 28, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.08 }, 0.45);
      offs.push(onFirstView(el.querySelector('.ft-cta'), top));

      const word = gsap.timeline({ paused: true });
      word.fromTo('.ft-wm', { yPercent: 110, clipPath: 'inset(0% 100% 0% 0%)' }, { yPercent: 0, clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.out' })
        .from('.ft-base > *', { autoAlpha: 0, y: 10, duration: 0.8, ease: 'power2.out', stagger: 0.08 }, 0.5);
      offs.push(onFirstView(el.querySelector('.ft-word'), word, '0px'));
    }, el);

    // Mouse only: the WhatsApp button leans towards the pointer.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const btn = el.querySelector('.ft-btn');
      if (btn) {
        // The springy return below overwrites the follow tweens, so they are
        // made fresh on each new hover (otherwise the pull worked only once).
        let x, y;
        const move = (e) => {
          if (!x) {
            x = gsap.quickTo(btn, 'x', { duration: 0.5, ease: 'power3.out' });
            y = gsap.quickTo(btn, 'y', { duration: 0.5, ease: 'power3.out' });
          }
          const r = btn.getBoundingClientRect();
          x((e.clientX - (r.left + r.width / 2)) * 0.2);
          y((e.clientY - (r.top + r.height / 2)) * 0.3);
        };
        const leave = () => {
          x = y = null;
          gsap.to(btn, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.45)', overwrite: true });
        };
        btn.addEventListener('pointermove', move);
        btn.addEventListener('pointerleave', leave);
        offs.push(() => {
          btn.removeEventListener('pointermove', move);
          btn.removeEventListener('pointerleave', leave);
        });
      }
    }

    return () => {
      offs.forEach((f) => f());
      ctx.revert();
    };
  }, []);

  const toTop = () => glideTo(0);

  return (
    <footer className="ft" ref={root}>
      <div className="ft-in">
        <div className="ft-cta">
          <div className="ft-cta-in">
            <h2>
              {data.headline.before} <em>{data.headline.accent}</em>
            </h2>
            <p>{data.subline}</p>
            <div className="ft-actions">
              {waHref && (
                <a className="ft-btn" href={waHref} target="_blank" rel="noopener noreferrer">
                  {data.cta}
                  <Arrow />
                </a>
              )}
              <a className="ft-ghost" href="#start">
                Start a project
              </a>
            </div>
          </div>
        </div>

        <span className="ft-rule" aria-hidden="true" />

        <div className="ft-grid">
          <div className="ft-col ft-brand">
            <a className="ft-logo" href="/" aria-label={`${brand} home`}>
              <img src="/logo/sitecaliber-horizontal-reversed.svg" alt="" width="128" height="28" />
            </a>
            <p>{data.blurb}</p>
          </div>

          <div className="ft-col" role="navigation" aria-label="Footer">
            <p className="ft-h">Explore</p>
            <ul>
              {data.links.map((l) => (
                <li key={l.href}>
                  <a href={l.href}>{l.label}</a>
                </li>
              ))}
            </ul>
          </div>

          <div className="ft-col">
            <p className="ft-h">Contact</p>
            <ul>
              {waHref && (
                <li>
                  <a href={waHref} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                </li>
              )}
              {tel && (
                <li>
                  <a href={`tel:+${tel}`}>{contact.phone}</a>
                </li>
              )}
              {contact.email && (
                <li>
                  <a href={`mailto:${contact.email}`}>{contact.email}</a>
                </li>
              )}
              {contact.location && <li className="ft-place">{contact.location}</li>}
            </ul>
          </div>
        </div>

        {/* The official wordmark (from the logo kit), rising out of a mask. */}
        <div className="ft-word" aria-hidden="true">
          <img className="ft-wm" src="/logo/sitecaliber-wordmark-reversed.svg" alt="" width="627" height="63" />
        </div>

        <div className="ft-base">
          <p>
            © {year} {brand}. All rights reserved. <a className="ft-legal" href="/privacy">Privacy policy</a>
          </p>
          <button type="button" className="ft-top" onClick={toTop}>
            Back to top
            <Arrow up />
          </button>
        </div>
      </div>
    </footer>
  );
}
