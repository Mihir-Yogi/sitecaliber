import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import '../showcase/showcase.css'; // shared heading styles
import '../founder/founder.css';

gsap.registerPlugin(ScrollTrigger);

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const digits = (s = '') => s.replace(/\D/g, '');

// A short, personal hello from the founder: a portrait beside a few lines,
// so visitors know who they will actually be working with.
export default function Founder({ data, contact = {} }) {
  const root = useRef(null);
  const wa = digits(contact.whatsapp);
  const waHref = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(data.message || '')}` : null;

  useEffect(() => {
    if (reduced()) return;
    let io;
    const ctx = gsap.context(() => {
      // The portrait opens upward like a curtain while the photo settles.
      // It waits, paused, until the section really scrolls into view the
      // first time (a live in-view check, so the trigger point can't go
      // stale while the page above is still loading).
      const tl = gsap.timeline({ paused: true });
      tl.fromTo('.fd-photo', { clipPath: 'inset(100% 0% 0% 0% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.3, ease: 'expo.inOut' })
        .from('.fd-photo img', { scale: 1.18, duration: 1.6, ease: 'expo.out' }, 0.2)
        .from('.fd-chip', { y: 12, autoAlpha: 0, duration: 0.7, ease: 'power3.out' }, 0.9)
        .from('.fd-copy > *', { y: 28, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.08 }, 0.35)
        // The accent name rises in letter by letter.
        .from('.fd-ch', { yPercent: 70, rotate: 10, autoAlpha: 0, duration: 0.9, ease: 'back.out(2)', stagger: 0.045 }, 0.6)
        // The rule draws in, then the signature writes itself left to right.
        .fromTo('.fd-rule', { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'expo.inOut' }, 0.8)
        .fromTo('.fd-name', { clipPath: 'inset(-20% 100% -20% 0%)' }, { clipPath: 'inset(-20% 0% -20% 0%)', duration: 1.5, ease: 'power2.inOut' }, 1.1);

      // Plays once its top passes 78% of the screen height. If a refresh
      // lands the page below the section, it simply shows finished.
      io = new IntersectionObserver(
        ([e]) => {
          if (e.isIntersecting) tl.play();
          else if (e.boundingClientRect.top < 0) tl.progress(1);
          else return;
          io.disconnect();
        },
        { rootMargin: '0px 0px -22% 0px' }
      );
      io.observe(root.current);

      // The green dot on the label breathes softly.
      gsap.fromTo('.fd-ring', { scale: 1, autoAlpha: 0.55 }, { scale: 2.8, autoAlpha: 0, duration: 1.8, ease: 'power2.out', repeat: -1, repeatDelay: 0.6 });
    }, root.current);

    // Computers only: a gentle drift of the photo inside its frame while
    // scrolling past. The photo is a little taller than the frame there
    // (founder.css), so the drift never uncovers an edge. Phones keep it still.
    const mm = gsap.matchMedia(root.current);
    mm.add('(min-width: 800px) and (hover: hover) and (pointer: fine)', () => {
      gsap.fromTo('.fd-photo img', { yPercent: -4 }, {
        yPercent: 4, ease: 'none',
        scrollTrigger: { trigger: '.fd-photo', start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });

    // Mouse only: the WhatsApp link leans in like a magnet.
    const offs = [];
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const link = root.current.querySelector('.fd-link');
      if (link) {
        const arrow = link.querySelector('svg');
        // Fresh follow tweens on each hover: the springy return overwrites them.
        let lx, ly;
        const lmove = (e) => {
          if (!lx) {
            lx = gsap.quickTo(link, 'x', { duration: 0.5, ease: 'power3.out' });
            ly = gsap.quickTo(link, 'y', { duration: 0.5, ease: 'power3.out' });
          }
          const r = link.getBoundingClientRect();
          lx((e.clientX - (r.left + r.width / 2)) * 0.2);
          ly((e.clientY - (r.top + r.height / 2)) * 0.3);
        };
        // The arrow slips out to the top right and comes back in from the bottom left.
        const lenter = () => gsap.timeline({ overwrite: true })
          .to(arrow, { x: 10, y: -10, autoAlpha: 0, duration: 0.22, ease: 'power2.in' })
          .fromTo(arrow, { x: -10, y: 10 }, { x: 0, y: 0, autoAlpha: 1, duration: 0.4, ease: 'back.out(2.5)' });
        const lleave = () => { lx = ly = null; gsap.to(link, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.45)', overwrite: true }); };
        link.addEventListener('pointermove', lmove);
        link.addEventListener('pointerenter', lenter);
        link.addEventListener('pointerleave', lleave);
        offs.push(() => { link.removeEventListener('pointermove', lmove); link.removeEventListener('pointerenter', lenter); link.removeEventListener('pointerleave', lleave); });
      }
    }

    return () => { io?.disconnect(); offs.forEach((f) => f()); mm.revert(); ctx.revert(); };
  }, []);

  return (
    <section className="fd" id="studio" ref={root} aria-labelledby="founder-title">
      <div className="fd-grid">
        <figure className="fd-photo">
          <picture>
            {data.photo && <source srcSet={data.photo} type="image/webp" />}
            <img src={data.photoFallback || data.photo} alt={`${data.name}, ${data.role}`} width="960" height="1200" loading="lazy" decoding="async" />
          </picture>
          <figcaption className="fd-chip">
            <i aria-hidden="true"><span className="fd-ring" /></i>
            {data.chip || data.role}
          </figcaption>
        </figure>

        <div className="fd-copy">
          <p className="fd-tag">{data.tagline}</p>
          <h2 id="founder-title">
            {data.headline.before}{' '}
            <em aria-label={data.headline.accent}>
              {[...data.headline.accent].map((ch, i) => (
                <span key={i} className="fd-ch" aria-hidden="true">{ch}</span>
              ))}
            </em>
          </h2>
          {data.text.map((t) => (
            <p key={t} className="fd-text">{t}</p>
          ))}
          <div className="fd-sign">
            <span className="fd-rule" aria-hidden="true" />
            <span className="fd-name">{data.name}</span>
            <span className="fd-role">{data.role}</span>
          </div>
          {waHref && (
            <a className="fd-link" href={waHref} target="_blank" rel="noopener noreferrer">
              {data.cta}
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path d="M4 12L12 4M6 4h6v6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
