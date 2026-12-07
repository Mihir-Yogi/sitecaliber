import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';

// The private admin desk: sign in, then hide, show or delete reviews.
// The password is sent once to the server, which checks it against a stored
// hash and answers with an httpOnly session cookie. Nothing is kept in this
// page or in the browser's storage. No links point here.
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const api = async (path, opts = {}) => {
  const res = await fetch(`/api${path}`, {
    ...opts,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(out.error || 'Something went wrong. Please try again.');
    err.status = res.status;
    throw err;
  }
  return out;
};

const when = (d) => {
  const t = new Date(d);
  return Number.isNaN(+t) ? '' : t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const Stars = ({ value }) => (
  <span className="dk-stars" role="img" aria-label={`${value} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <svg key={n} viewBox="0 0 20 20" width="1em" height="1em" aria-hidden="true" className={n <= value ? 'is-on' : ''}>
        <path d="M10 1.8l2.47 5.2 5.7.7-4.2 3.94 1.08 5.64L10 14.5l-5.05 2.78 1.08-5.64L1.83 7.7l5.7-.7L10 1.8z" />
      </svg>
    ))}
  </span>
);

function SignIn({ onIn }) {
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const card = useRef(null);

  useLayoutEffect(() => {
    if (reduced()) return;
    const tw = gsap.from(card.current, { y: 24, autoAlpha: 0, duration: 0.9, ease: 'expo.out' });
    return () => tw.kill();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!pw) return setError('Enter your password.');
    setBusy(true);
    setError('');
    try {
      await api('/admin/login', { method: 'POST', body: JSON.stringify({ password: pw }) });
      setPw(''); // don't keep it around
      const out = await api('/reviews/all');
      onIn(out.reviews);
    } catch (err) {
      setError(err.message);
      if (!reduced()) gsap.fromTo(card.current, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="dk-in">
      <form className="dk-card" ref={card} onSubmit={submit} noValidate>
        <img src="/logo/sitecaliber-horizontal.svg" alt="SITECALIBER" height="26" />
        <h1>
          Your <em>desk</em>
        </h1>
        <p>Sign in to manage the reviews on your website.</p>
        <label>
          <span>Password</span>
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" autoFocus />
        </label>
        {error && <p className="dk-err" role="alert">{error}</p>}
        <button type="submit" className="dk-btn" disabled={busy}>
          {busy ? 'Checking…' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}

function Row({ r, onStatus, onDelete }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const hidden = r.status === 'hidden';

  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className={`dk-row${hidden ? ' is-hidden' : ''}`} data-id={r.id}>
      <div className="dk-meta">
        <Stars value={r.rating} />
        <span className={`dk-pill${hidden ? ' is-off' : ''}`}>{hidden ? 'Hidden' : 'Live'}</span>
      </div>
      <blockquote>{r.text}</blockquote>
      <p className="dk-who">
        <b>{r.name}</b>
        {[r.business, when(r.date)].filter(Boolean).map((s) => (
          <span key={s}> · {s}</span>
        ))}
      </p>
      <div className="dk-acts">
        {asking ? (
          <>
            <span className="dk-ask">Delete this review for good?</span>
            <button key="cancel" type="button" className="dk-act" disabled={busy} onClick={() => setAsking(false)}>
              Cancel
            </button>
            <button key="confirm" type="button" className="dk-act is-danger" disabled={busy} onClick={() => run(() => onDelete(r.id))}>
              Yes, delete
            </button>
          </>
        ) : (
          <>
            <button key="toggle" type="button" className="dk-act" disabled={busy} onClick={() => run(() => onStatus(r.id, hidden ? 'approved' : 'hidden'))}>
              {hidden ? 'Show on site' : 'Hide from site'}
            </button>
            <button key="delete" type="button" className="dk-act is-quiet" disabled={busy} onClick={() => setAsking(true)}>
              Delete
            </button>
          </>
        )}
      </div>
    </li>
  );
}

function Reviews({ initial, onOut }) {
  const [list, setList] = useState(initial);
  const [view, setView] = useState('all');
  const [error, setError] = useState('');
  const listEl = useRef(null);

  const live = list.filter((r) => r.status !== 'hidden');
  const avg = live.length ? (live.reduce((t, r) => t + r.rating, 0) / live.length).toFixed(1) : '';
  const shown = useMemo(
    () => (view === 'all' ? list : list.filter((r) => (view === 'live' ? r.status !== 'hidden' : r.status === 'hidden'))),
    [list, view]
  );

  // Rows rise in when the list or the view changes.
  useLayoutEffect(() => {
    if (reduced() || !listEl.current) return;
    const rows = listEl.current.querySelectorAll('.dk-row');
    const tw = gsap.from(rows, { y: 18, autoAlpha: 0, duration: 0.6, ease: 'expo.out', stagger: 0.04 });
    return () => tw.revert();
  }, [view]);

  const fail = (err) => {
    if (err.status === 401) return onOut();
    setError(err.message);
  };

  const onStatus = async (id, status) => {
    setError('');
    try {
      const out = await api(`/reviews/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      setList((l) => l.map((r) => (r.id === id ? { ...r, status: out.review?.status ?? status } : r)));
    } catch (err) {
      fail(err);
    }
  };

  const onDelete = async (id) => {
    setError('');
    try {
      await api(`/reviews/${id}`, { method: 'DELETE' });
      const el = listEl.current?.querySelector(`[data-id="${id}"]`);
      const drop = () => setList((l) => l.filter((r) => r.id !== id));
      if (el && !reduced()) gsap.to(el, { height: 0, autoAlpha: 0, paddingTop: 0, paddingBottom: 0, duration: 0.45, ease: 'power3.inOut', onComplete: drop });
      else drop();
    } catch (err) {
      fail(err);
    }
  };

  const refresh = async () => {
    setError('');
    try {
      setList((await api('/reviews/all')).reviews);
    } catch (err) {
      fail(err);
    }
  };

  const tabs = [
    ['all', 'All', list.length],
    ['live', 'Live', live.length],
    ['hidden', 'Hidden', list.length - live.length],
  ];

  return (
    <div className="dk">
      <header className="dk-top">
        <a href="/" aria-label="Open the website">
          <img src="/logo/sitecaliber-horizontal.svg" alt="SITECALIBER" height="24" />
        </a>
        <div className="dk-top-r">
          <button type="button" className="dk-link" onClick={refresh}>
            Refresh
          </button>
          <button type="button" className="dk-link" onClick={onOut}>
            Sign out
          </button>
        </div>
      </header>

      <main className="dk-main">
        <p className="dk-tag">Desk</p>
        <h1>
          Your <em>reviews</em>
        </h1>
        <p className="dk-sub">
          {live.length ? `${live.length} live on the website · average ${avg} stars.` : 'Nothing live on the website right now.'} New reviews go live
          straight away; hide or delete any you don't want.
        </p>

        <div className="dk-tabs" role="tablist" aria-label="Filter reviews">
          {tabs.map(([id, label, n]) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} className="dk-tab" onClick={() => setView(id)}>
              {label} <span>{n}</span>
            </button>
          ))}
        </div>

        {error && <p className="dk-err" role="alert">{error}</p>}

        {shown.length ? (
          <ul className="dk-list" ref={listEl}>
            {shown.map((r) => (
              <Row key={r.id} r={r} onStatus={onStatus} onDelete={onDelete} />
            ))}
          </ul>
        ) : (
          <p className="dk-empty">{list.length ? 'Nothing here.' : 'No reviews yet. They will show up here as soon as someone writes one.'}</p>
        )}
      </main>
    </div>
  );
}

export default function Desk() {
  const [session, setSession] = useState(null); // { reviews }
  const [checking, setChecking] = useState(true);

  // Already signed in? The server reads its own cookie and says.
  useEffect(() => {
    api('/admin/session')
      .then((s) => (s.signedIn ? api('/reviews/all').then((out) => setSession({ reviews: out.reviews })) : null))
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);

  const out = () => {
    api('/admin/logout', { method: 'POST' }).catch(() => {});
    setSession(null);
  };

  if (checking) return <main className="dk-in" aria-busy="true" />;
  if (!session) return <SignIn onIn={(reviews) => setSession({ reviews })} />;
  return <Reviews initial={session.reviews} onOut={out} />;
}