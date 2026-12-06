import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { glideTo } from '../motion/scroll.js';
import '../showcase/showcase.css'; // shared section heading styles
import '../reviews/reviews.css';

gsap.registerPlugin(ScrollTrigger);

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const SHOW = 6;

// Google Identity Services is loaded only when someone opens the form.
let gisLoad;
const loadGis = () =>
  (gisLoad ??= new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = resolve;
    s.onerror = () => {
      gisLoad = null;
      reject(new Error('gis'));
    };
    document.head.appendChild(s);
  }));

// Reads the name and photo from the Google token for display only; the
// server verifies the token itself before saving anything.
const readToken = (jwt) => {
  try {
    const b = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return {};
  }
};

const monthYear = (d) => {
  const t = new Date(d);
  return Number.isNaN(+t) ? '' : t.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
};

const Star = ({ on }) => (
  <svg viewBox="0 0 20 20" width="1em" height="1em" aria-hidden="true" className={on ? 'is-on' : ''}>
    <path d="M10 1.8l2.47 5.2 5.7.7-4.2 3.94 1.08 5.64L10 14.5l-5.05 2.78 1.08-5.64L1.83 7.7l5.7-.7L10 1.8z" />
  </svg>
);

const Stars = ({ value, label = true }) => (
  <span className="rv-stars" role={label ? 'img' : undefined} aria-label={label ? `${value} out of 5 stars` : undefined}>
    {[1, 2, 3, 4, 5].map((n) => <Star key={n} on={n <= Math.round(value)} />)}
  </span>
);

function Avatar({ src, name }) {
  const [broken, setBroken] = useState(false);
  const initials = (name || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return src && !broken ? (
    <img className="rv-av" src={src} alt="" width="36" height="36" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
  ) : (
    <span className="rv-av rv-av-i" aria-hidden="true">{initials}</span>
  );
}

const Verified = () => (
  <span className="rv-ver">
    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
      <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    Verified with Google
  </span>
);

// Reviews: real reviews from people signed in with Google, and the form to
// write one. All motion is GSAP.
export default function Reviews({ data }) {
  const f = data.form || {};
  const [state, setState] = useState({ loading: true, clientId: '', count: 0, average: 0, reviews: [] });
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(null); // { credential, name, picture }
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState('');
  const [business, setBusiness] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null); // 'approved' | 'pending'
  const [gisFailed, setGisFailed] = useState(false);
  const root = useRef(null);
  const panel = useRef(null);
  const gBtn = useRef(null);
  const avgEl = useRef(null);

  // Load the published reviews.
  useEffect(() => {
    const ctrl = new AbortController();
    fetch('/api/reviews', { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setState({ loading: false, ...d }))
      .catch((e) => e?.name !== 'AbortError' && setState((s) => ({ ...s, loading: false })));
    return () => ctrl.abort();
  }, []);

  // With no reviews yet, the section is just the form (no heading, no list).
  const has = state.reviews.length > 0;
  const formOpen = open || (!state.loading && !has);

  // Section arrival (once the heading is there).
  useEffect(() => {
    if (reduced() || !has) return;
    const ctx = gsap.context(() => {
      gsap.from('.sc-head > *', {
        y: 30, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.08,
        scrollTrigger: { trigger: '.sc-head', start: 'top 88%', once: true },
      });
      gsap.from('.rv-top > *', {
        y: 30, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.1,
        scrollTrigger: { trigger: '.rv-top', start: 'top 88%', once: true },
      });
    }, root.current);
    return () => ctx.revert();
  }, [has]);

  // Form-only mode: the form is simply there and rises in once.
  useLayoutEffect(() => {
    if (state.loading || has || !panel.current) return;
    gsap.set(panel.current, { height: 'auto', autoAlpha: 1 });
    if (reduced()) return;
    const tw = gsap.from(panel.current.querySelector('.rv-form'), {
      y: 36, autoAlpha: 0, duration: 1, ease: 'expo.out',
      scrollTrigger: { trigger: panel.current, start: 'top 90%', once: true },
    });
    return () => tw.scrollTrigger?.kill();
  }, [state.loading, has]);

  // Reviews rise in when they arrive (and when more are shown).
  useLayoutEffect(() => {
    if (reduced() || state.loading || !root.current) return;
    const items = root.current.querySelectorAll('.rv-item:not([data-in])');
    if (!items.length) return;
    items.forEach((el) => el.setAttribute('data-in', ''));
    const tw = gsap.from(items, {
      y: 36, autoAlpha: 0, duration: 0.9, ease: 'expo.out', stagger: 0.07,
      scrollTrigger: { trigger: '.rv-list', start: 'top 88%', once: true },
    });
    return () => tw.scrollTrigger?.kill();
  }, [state.loading, state.reviews.length, all]);

  // The average counts up.
  useEffect(() => {
    const el = avgEl.current;
    if (!el || !state.average) return;
    const o = { v: 0 };
    const tw = gsap.to(o, {
      v: state.average, duration: reduced() ? 0 : 1.2, ease: 'power3.out',
      onUpdate: () => (el.textContent = o.v.toFixed(1)),
      scrollTrigger: { trigger: el, start: 'top 92%', once: true },
    });
    return () => tw.kill();
  }, [state.average]);

  // The form panel opens and closes in place.
  useLayoutEffect(() => {
    gsap.set(panel.current, { height: 0, autoAlpha: 0 });
  }, []);
  const toggleForm = () => {
    const next = !open;
    setOpen(next);
    const d = reduced() ? 0 : 0.6;
    gsap.to(panel.current, {
      height: next ? 'auto' : 0, autoAlpha: next ? 1 : 0, duration: d, ease: 'power3.inOut', overwrite: true,
      onComplete: () => {
        ScrollTrigger.refresh();
        if (next) {
          const top = panel.current.getBoundingClientRect().top;
          if (top > window.innerHeight * 0.6) glideTo(window.scrollY + top - 120);
        }
      },
    });
  };

  // Show the Google button while the form is open and nobody is signed in.
  useEffect(() => {
    if (!formOpen || user || done || !state.clientId) return;
    let live = true;
    loadGis()
      .then(() => {
        if (!live || !gBtn.current) return;
        const g = window.google.accounts.id;
        g.initialize({
          client_id: state.clientId,
          callback: (res) => {
            const p = readToken(res.credential);
            setUser({ credential: res.credential, name: p.name || p.given_name || 'You', picture: p.picture || '' });
            setError('');
          },
          ux_mode: 'popup',
          context: 'signin',
        });
        g.renderButton(gBtn.current, {
          theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', logo_alignment: 'left',
          width: Math.min(320, gBtn.current.offsetWidth || 320),
        });
      })
      .catch(() => live && setGisFailed(true));
    return () => {
      live = false;
    };
  }, [formOpen, user, done, state.clientId]);

  const signOut = () => {
    window.google?.accounts?.id?.disableAutoSelect();
    setUser(null);
  };

  const pickStar = (n, el) => {
    setRating(n);
    if (!reduced()) gsap.fromTo(el, { scale: 0.6 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return setError('Please choose a star rating.');
    if (text.trim().length < 10) return setError('Please write a few words (at least 10 characters).');
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: user.credential, rating, text, business }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) setUser(null);
        throw new Error(out.error || 'Could not post right now. Please try again.');
      }
      setDone(out.status);
      setOpen(true); // keep the thank-you visible if the list appears now
      if (out.status === 'approved' && out.review) {
        setState((s) => {
          const rest = s.reviews.filter((r) => r.id !== out.review.id);
          const reviews = [out.review, ...rest];
          const average = Math.round((reviews.reduce((t, r) => t + r.rating, 0) / reviews.length) * 10) / 10;
          return { ...s, reviews, count: reviews.length, average };
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const shown = all ? state.reviews : state.reviews.slice(0, SHOW);
  const stars = hover || rating;

  return (
    <section className="rv" id="reviews" ref={root} {...(has ? { 'aria-labelledby': 'reviews-title' } : { 'aria-label': f.title })}>
      {has && (
      <header className="sc-head">
        <p className="sc-tag">{data.tagline}</p>
        <h2 id="reviews-title">
          {data.headline.before} <em>{data.headline.accent}</em> {data.headline.after}
        </h2>
        <p className="sc-sub">{data.subline}</p>
      </header>
      )}

      <div className={`rv-wrap${has ? '' : ' is-solo'}`}>
        {has && (
        <div className="rv-top">
            <div className="rv-score">
              <strong ref={avgEl}>{state.average.toFixed(1)}</strong>
              <div>
                <Stars value={state.average} />
                <p>
                  {state.count} Google-verified {state.count === 1 ? 'review' : 'reviews'}
                </p>
              </div>
            </div>
          <button type="button" className="rv-write" aria-expanded={open} aria-controls="rv-panel" onClick={toggleForm}>
            {open ? 'Close' : data.write}
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              {open ? (
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              ) : (
                <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
        )}

        {/* The form */}
        <div className="rv-panel" id="rv-panel" ref={panel} aria-hidden={!formOpen}>
          <div className="rv-form">
            <p className="rv-ft">{f.title}</p>
            {done ? (
              <p className="rv-done" role="status">
                {done === 'approved' ? f.thanks : f.pending}
              </p>
            ) : !state.clientId ? (
              <p className="rv-msg">Reviews open soon. Thank you for your patience.</p>
            ) : !user ? (
              <div className="rv-signin">
                <p className="rv-msg">{f.signin}</p>
                <div className="rv-gbtn" ref={gBtn} />
                {gisFailed && <p className="rv-err">Google sign-in could not load. Check your connection and try again.</p>}
              </div>
            ) : (
              <form onSubmit={submit} noValidate>
                <div className="rv-me">
                  <Avatar src={user.picture} name={user.name} />
                  <span>
                    <b>{user.name}</b>
                    <small>Signed in with Google</small>
                  </span>
                  <button type="button" className="rv-link" onClick={signOut}>
                    Not you?
                  </button>
                </div>

                <fieldset className="rv-field">
                  <legend>{f.ratingLabel}</legend>
                  <div className="rv-rate" role="radiogroup" aria-label={f.ratingLabel} onMouseLeave={() => setHover(0)}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={rating === n}
                        aria-label={`${n} star${n > 1 ? 's' : ''}`}
                        className="rv-rate-b"
                        onMouseEnter={() => setHover(n)}
                        onClick={(e) => pickStar(n, e.currentTarget)}
                      >
                        <Star on={n <= stars} />
                      </button>
                    ))}
                  </div>
                </fieldset>

                <label className="rv-field">
                  <span>{f.textLabel}</span>
                  <textarea
                    rows={4}
                    maxLength={600}
                    value={text}
                    placeholder={f.textHint}
                    onChange={(e) => setText(e.target.value)}
                  />
                  <small className="rv-count">{text.length}/600</small>
                </label>

                <label className="rv-field">
                  <span>{f.businessLabel}</span>
                  <input type="text" maxLength={80} value={business} onChange={(e) => setBusiness(e.target.value)} autoComplete="organization" />
                </label>

                {error && <p className="rv-err" role="alert">{error}</p>}

                <button type="submit" className="rv-submit" disabled={busy}>
                  {busy ? 'Posting…' : f.submit}
                </button>
              </form>
            )}
          </div>
        </div>

        {shown.length > 0 && (
          <div className="rv-list">
            {shown.map((r) => (
              <figure key={r.id} className="rv-item">
                <Stars value={r.rating} />
                <blockquote>{r.text}</blockquote>
                <figcaption>
                  <Avatar src={r.picture} name={r.name} />
                  <span>
                    <b>{r.name}</b>
                    <small>
                      {[r.business, monthYear(r.date)].filter(Boolean).join(' · ')}
                    </small>
                  </span>
                  <Verified />
                </figcaption>
              </figure>
            ))}
          </div>
        )}
        {state.reviews.length > SHOW && (
          <div className="rv-more-row">
            <button type="button" className="rv-more" onClick={() => setAll((v) => !v)}>
              {all ? 'Show fewer' : `Show all ${state.reviews.length} reviews`}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
