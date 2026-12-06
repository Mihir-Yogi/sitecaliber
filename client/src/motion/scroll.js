import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// GSAP scrolling for in-page jumps only (links to a section, back to top,
// step jumps). Normal wheel and touch scrolling are never taken over.
// The glide is longer for longer jumps and stops the moment the visitor
// scrolls themselves.
export function glideTo(y) {
  const target = typeof y === 'number' ? Math.max(0, y) : y;
  if (reduced()) {
    const top = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, top);
    return;
  }
  const to = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY;
  const dist = Math.abs(to - window.scrollY);
  gsap.to(window, {
    scrollTo: { y: target, autoKill: true },
    duration: gsap.utils.clamp(0.6, 1.6, 0.5 + dist / 4000),
    ease: 'power3.inOut',
    overwrite: true,
  });
}

// Every link to "#section" on the page glides there.
export function smoothAnchors() {
  const onClick = (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href^="#"]');
    if (!a) return;
    const id = decodeURIComponent(a.getAttribute('href').slice(1));
    const el = id && document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    glideTo(el);
    history.replaceState(null, '', `#${id}`);
  };
  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}

// Scroll reveals measure where each section is when they are set up. Images,
// fonts and loaded content can push sections down afterwards, which made
// reveals fire before their section was on screen. Re-measure whenever the
// page height settles at a new size.
export function keepTriggersFresh() {
  let last = document.documentElement.scrollHeight;
  let timer;
  const ro = new ResizeObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const h = document.documentElement.scrollHeight;
      if (Math.abs(h - last) < 2) return;
      last = h;
      ScrollTrigger.refresh();
    }, 150);
  });
  ro.observe(document.body);
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  return () => {
    clearTimeout(timer);
    ro.disconnect();
  };
}
