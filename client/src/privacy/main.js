import gsap from 'gsap';
import './privacy.css';
import { loadGA } from '../ga.js';
import { off } from '../track.js';

if (!off()) loadGA();

document.querySelector('.pv-year').textContent = new Date().getFullYear();

// The heading and contents rise in once; the policy text itself is never hidden.
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && !document.hidden) {
  const tw = gsap.from('[data-in]', { y: 24, autoAlpha: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08, clearProps: 'all' });
  // If the tab goes off screen mid-way the animation clock pauses; finish it anyway.
  setTimeout(() => tw.progress(1), 1500);
}
