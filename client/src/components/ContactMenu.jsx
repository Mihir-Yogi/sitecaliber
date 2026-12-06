import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import LiquidGlass from './LiquidGlass.jsx';

const digits = (s = '') => s.replace(/\D/g, '');

// Recognisable icons, white on each app's colour: a phone handset, the
// WhatsApp logo and a mail envelope (all drawn on a 24 x 24 grid).
const ICONS = {
  phone: (
    <path d="M6.62 10.79a15.15 15.15 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02z" />
  ),
  whatsapp: (
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
  ),
  mail: (
    <path d="M20 4H4a2 2 0 0 0-1.99 2L2 18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5z" />
  ),
};

// "Let's connect" opens a liquid glass popup with three ways to reach out:
// a phone call, WhatsApp or email.
export default function ContactMenu({ label, contact = {}, onTouch = () => {} }) {
  const [open, setOpen] = useState(false);
  const btn = useRef(null);
  const root = useRef(null);
  const closing = useRef(false);
  const byKeyboard = useRef(false); // opened with Enter/Space: move focus onto the first option
  const downOutside = useRef(null); // where a press outside the card started

  // The hands' fingertips meet while the cursor is on the button or the card
  // (or the button has keyboard focus, or the card was opened by touch or
  // keyboard), and part as soon as it is on neither. A short delay bridges
  // the hand-over from button to card so the touch doesn't flicker.
  const over = useRef({ btn: false, card: false, focus: false, held: false });
  const partTimer = useRef(0);
  const sync = () => {
    const o = over.current;
    clearTimeout(partTimer.current);
    if (o.btn || o.card || o.focus || o.held) onTouch(true);
    else partTimer.current = setTimeout(() => onTouch(false), 120);
  };
  const setOver = (key, value) => {
    over.current[key] = value;
    sync();
  };

  // Desktop: moving the cursor off the card closes it, after a short grace
  // so a small slip doesn't. Only once the cursor has been on the card.
  const leaveTimer = useRef(0);
  const armed = useRef(false);
  const lastPointer = useRef('mouse');
  useEffect(() => () => {
    clearTimeout(partTimer.current);
    clearTimeout(leaveTimer.current);
  }, []);

  const wa = digits(contact.whatsapp);
  const tel = digits(contact.phone);
  // All three always show. Until a detail is filled in, its button says what
  // it does and stays inert instead of pointing nowhere.
  const options = [
    { key: 'phone', title: 'Phone', note: contact.phone || 'Call me', href: tel && `tel:+${tel}` },
    {
      key: 'whatsapp', title: 'WhatsApp', note: contact.whatsapp || 'Chat on WhatsApp',
      href: wa && `https://wa.me/${wa}${contact.message ? `?text=${encodeURIComponent(contact.message)}` : ''}`,
      external: true,
    },
    {
      key: 'mail', title: 'Email', note: contact.email || 'Send an email',
      href: contact.email && `mailto:${contact.email}?subject=${encodeURIComponent('Project enquiry')}`,
    },
  ];

  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Pin the panel to a screen rectangle so it can be morphed freely.
  const pin = (panel, r, radius) =>
    gsap.set(panel, { position: 'fixed', margin: 0, left: r.left, top: r.top, width: r.width, height: r.height, borderRadius: radius });

  // Opening: the black "Let's connect" pill grows into the glass card. The
  // pill's face (.lg-skin) fades away as the glass takes over, then the
  // options rise in. Layout effect, so the final card is never seen first.
  useLayoutEffect(() => {
    if (!open) return;
    closing.current = false;
    const el = root.current;
    const panel = el.querySelector('.lg-panel');
    const body = panel.querySelector('.lg-body');
    const skin = panel.querySelector('.lg-skin');
    const from = btn.current.getBoundingClientRect();
    const to = panel.getBoundingClientRect();
    const quick = reducedMotion();

    body.style.width = `${to.width}px`; // no reflow while the card grows
    pin(panel, from, from.height / 2);
    btn.current.style.visibility = 'hidden';

    const tl = gsap.timeline({
      defaults: { ease: 'power3.inOut' },
      onComplete: () => {
        gsap.set(panel, { clearProps: 'position,margin,left,top,width,height,borderRadius' });
        body.style.width = '';
      },
    });
    if (quick) tl.timeScale(20);
    tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'power1.out' }, 0)
      .set(el, { visibility: 'visible' }, 0)
      .to(panel, { left: to.left, top: to.top, width: to.width, height: to.height, borderRadius: 28, duration: 0.8 }, 0)
      .fromTo(skin, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.35, ease: 'power1.inOut' }, 0.12)
      .fromTo(
        panel.querySelectorAll('.lg-rise'),
        { autoAlpha: 0, y: 12 },
        { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out', stagger: 0.06 },
        0.45
      )
      // Focus the first option once it is visible (hidden elements can't take focus).
      .call(() => (byKeyboard.current ? panel.querySelector('.lg-opt') : panel).focus({ preventScroll: true }), null, 0.8);

    const onKey = (e) => {
      if (e.key === 'Escape') close(true);
      if (e.key === 'Tab') {
        // Keep focus inside the popup.
        const f = [...panel.querySelectorAll('.lg-opt')];
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener('keydown', onKey);

    // Scrolling the page closes the card: it shrinks back into the button,
    // following it as it moves. A few pixels of drift don't count.
    const y0 = window.scrollY;
    const onScroll = () => Math.abs(window.scrollY - y0) > 6 && close();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      tl.kill();
      window.removeEventListener('scroll', onScroll);
      if (btn.current) btn.current.style.visibility = '';
    };
  }, [open]);

  // Closing: the options sink, the pill's face comes back and the card
  // shrinks into the button's spot, which then takes over again.
  // `fromKey`: closed with Esc. Only then (or if the card was opened from the
  // keyboard) does focus go back to the button; after a mouse or touch close
  // it doesn't, so no focus ring shows and the hands are free to part.
  function close(fromKey = false) {
    const refocus = fromKey === true || byKeyboard.current;
    clearTimeout(leaveTimer.current);
    if (closing.current) return;
    closing.current = true;
    armed.current = false;
    over.current.card = false;
    over.current.held = false;
    sync();
    const el = root.current;
    if (!el) return setOpen(false);
    const panel = el.querySelector('.lg-panel');
    const body = panel.querySelector('.lg-body');
    const skin = panel.querySelector('.lg-skin');
    gsap.killTweensOf([el, panel, skin, ...panel.querySelectorAll('.lg-rise')]);
    const from = panel.getBoundingClientRect();
    const r0 = parseFloat(getComputedStyle(panel).borderTopLeftRadius) || 28;
    body.style.width = `${from.width}px`;
    pin(panel, from, r0);

    // Shrink towards wherever the button is right now, measured every frame,
    // so the card always lands exactly on it.
    const morph = { t: 0 };
    const follow = () => {
      const to = btn.current.getBoundingClientRect();
      const t = morph.t;
      const mix = (a, b) => a + (b - a) * t;
      gsap.set(panel, {
        left: mix(from.left, to.left),
        top: mix(from.top, to.top),
        width: mix(from.width, to.width),
        height: mix(from.height, to.height),
        borderRadius: mix(r0, to.height / 2),
      });
    };

    const tl = gsap.timeline({
      defaults: { ease: 'power3.inOut' },
      onComplete: () => {
        btn.current.style.visibility = '';
        setOpen(false);
        if (refocus) btn.current?.focus({ preventScroll: true });
      },
    });
    if (reducedMotion()) tl.timeScale(20);
    tl.to(panel.querySelectorAll('.lg-rise'), { autoAlpha: 0, y: 8, duration: 0.25, ease: 'power2.in', stagger: { each: 0.03, from: 'end' } }, 0)
      .to(morph, { t: 1, duration: 0.7, onUpdate: follow }, 0.1)
      .to(skin, { autoAlpha: 1, duration: 0.35, ease: 'power1.inOut' }, 0.4)
      .to(el, { backgroundColor: 'rgba(247, 247, 245, 0)', duration: 0.6, ease: 'power1.inOut' }, 0.1);
  }

  // Button motion (GSAP): on hover or focus the pill lifts, its icon pops
  // with a little tilt, the arrow slides on and a light sheen sweeps across.
  // Pressing squeezes it. A button whose detail isn't filled in yet gives a
  // small shake instead of going anywhere.
  const TILT = { phone: -14, whatsapp: 10, mail: -8 };
  function hover(el, on) {
    const key = el.querySelector('.lg-ico').dataset.key;
    gsap.to(el, { yPercent: on ? -4 : 0, backgroundColor: on ? '#333' : '#222', duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
    gsap.to(el.querySelector('.lg-ico'), {
      scale: on ? 1.1 : 1, rotation: on ? TILT[key] : 0,
      duration: on ? 0.6 : 0.4, ease: on ? 'back.out(3)' : 'power2.out', overwrite: 'auto',
    });
    gsap.to(el.querySelector('.lg-go'), { x: on ? 4 : 0, opacity: on ? 1 : 0.7, duration: 0.4, ease: 'power3.out', overwrite: 'auto' });
    if (on) gsap.fromTo(el.querySelector('.lg-sheen'), { xPercent: -130 }, { xPercent: 330, duration: 0.9, ease: 'power2.inOut' });
  }
  function press(el, down) {
    gsap.to(el, { scale: down ? 0.97 : 1, duration: down ? 0.12 : 0.45, ease: down ? 'power2.out' : 'elastic.out(1, 0.5)', overwrite: 'auto' });
  }
  function pick(e, o) {
    if (o.href) {
      close();
      return;
    }
    e.preventDefault();
    gsap.fromTo(e.currentTarget.querySelector('.lg-ico'), { x: 0 }, { x: 0, keyframes: { x: [0, -5, 5, -3, 3, 0] }, duration: 0.45, ease: 'none' });
  }

  return (
    <>
      <button
        type="button"
        className="cta-btn"
        ref={btn}
        aria-haspopup="dialog"
        aria-expanded={open}
        onPointerDown={(e) => (lastPointer.current = e.pointerType)}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setOver('btn', true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setOver('btn', false)}
        onFocus={(e) => setOver('focus', e.currentTarget.matches(':focus-visible'))}
        onBlur={() => setOver('focus', false)}
        onClick={(e) => {
          byKeyboard.current = e.detail === 0;
          // Opened by touch or keyboard there is no cursor to follow, so the
          // hands stay joined until the card closes.
          armed.current = false;
          setOver('held', byKeyboard.current || lastPointer.current !== 'mouse');
          setOpen(true);
        }}
      >
        <span className="cta-label">
          <span>{label}</span>
          <span aria-hidden="true">{label}</span>
        </span>
        <span className="cta-icon" aria-hidden="true">
          <svg viewBox="0 0 16 16" width="12" height="12">
            <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>

      {open &&
        createPortal(
          <div
            className="lg-backdrop"
            ref={root}
            // Tap or click anywhere outside the card to close it. A press that
            // turns into a scroll or drag doesn't count.
            onPointerDown={(e) => {
              downOutside.current = e.target === e.currentTarget ? { x: e.clientX, y: e.clientY } : null;
            }}
            onPointerUp={(e) => {
              const d = downOutside.current;
              downOutside.current = null;
              if (d && e.target === e.currentTarget && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) close();
            }}
            onPointerCancel={() => (downOutside.current = null)}
          >
            <div
              className="lg-panel"
              role="dialog"
              aria-modal="true"
              aria-label={label}
              tabIndex={-1}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'mouse') return;
                clearTimeout(leaveTimer.current);
                armed.current = true;
                setOver('card', true);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'mouse') return;
                setOver('card', false);
                if (armed.current) leaveTimer.current = setTimeout(close, 300);
              }}
            >
              <LiquidGlass />
              <div className="lg-skin" aria-hidden="true">
                <span>{label}</span>
                <span className="cta-icon">
                  <svg viewBox="0 0 16 16" width="12" height="12">
                    <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>
              <div className="lg-body">
                <div className="lg-options">
                  {options.map((o) => (
                    <a
                      key={o.key}
                      className="lg-opt lg-rise"
                      href={o.href || undefined}
                      role={o.href ? undefined : 'button'}
                      tabIndex={0}
                      aria-disabled={!o.href || undefined}
                      {...(o.external && o.href ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      onPointerEnter={(e) => hover(e.currentTarget, true)}
                      onPointerLeave={(e) => hover(e.currentTarget, false)}
                      onFocus={(e) => e.currentTarget.matches(':focus-visible') && hover(e.currentTarget, true)}
                      onBlur={(e) => hover(e.currentTarget, false)}
                      onPointerDown={(e) => press(e.currentTarget, true)}
                      onPointerUp={(e) => press(e.currentTarget, false)}
                      onPointerCancel={(e) => press(e.currentTarget, false)}
                      onClick={(e) => pick(e, o)}
                      onKeyDown={(e) => !o.href && (e.key === 'Enter' || e.key === ' ') && pick(e, o)}
                    >
                      <span className="lg-sheen" aria-hidden="true" />
                      <span className={`lg-ico is-${o.key}`} data-key={o.key} aria-hidden="true">
                        <svg viewBox="0 0 24 24" width={o.key === 'whatsapp' ? 22 : 20} height={o.key === 'whatsapp' ? 22 : 20} fill="currentColor">
                          {ICONS[o.key]}
                        </svg>
                      </span>
                      <span className="lg-text">
                        <span className="lg-title">{o.title}</span>
                        <span className="lg-note">{o.note}</span>
                      </span>
                      <svg className="lg-go" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                        <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
