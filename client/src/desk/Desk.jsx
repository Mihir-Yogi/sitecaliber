import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { api, send } from './api.js';
import { reduced, settle } from './ui.jsx';
import Overview from './Overview.jsx';
import Enquiries from './Enquiries.jsx';
import ReviewsPage from './ReviewsPage.jsx';
import Visitors from './Visitors.jsx';
import WorkPage from './WorkPage.jsx';

// The private admin desk. The password is sent once to the server, which
// checks it against a stored hash and answers with an httpOnly session cookie.
// Nothing secret is kept in this page or in the browser's storage.

const PAGES = [
  {
    id: 'overview',
    label: 'Overview',
    icon: 'M3 10.5L10 4l7 6.5M5 9v7h3.5v-4h3v4H15V9',
  },
  {
    id: 'enquiries',
    label: 'Enquiries',
    icon: 'M3 5.5h14v9H3zM3 6l7 5 7-5',
  },
  {
    id: 'work',
    label: 'Work',
    icon: 'M3.5 4.5h13v11h-13zM3.5 12.5l3.8-3.6 3 2.8 2.2-2 4 3.6',
  },
  {
    id: 'reviews',
    label: 'Reviews',
    icon: 'M10 3.2l2 4.2 4.6.6-3.4 3.2.9 4.6L10 13.5l-4.1 2.3.9-4.6-3.4-3.2 4.6-.6z',
  },
  {
    id: 'visitors',
    label: 'Visitors',
    icon: 'M4 16V11M8 16V6M12 16V9M16 16V4',
  },
];

// #/enquiries/new/<id> -> { page: 'enquiries', filter: 'new', id }
const readHash = () => {
  const [page, filter, id] = window.location.hash.replace(/^#\/?/, '').split('/');
  return { page: PAGES.some((p) => p.id === page) ? page : 'overview', filter: filter || 'all', id: id || null };
};

function SignIn({ onIn }) {
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const card = useRef(null);

  useLayoutEffect(() => {
    if (reduced()) return;
    const tw = gsap.from(card.current, { y: 24, autoAlpha: 0, duration: 0.9, ease: 'expo.out' });
    const stop = settle(tw);
    return () => {
      stop();
      tw.kill();
    };
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!pw) return setError('Enter your password.');
    setBusy(true);
    setError('');
    try {
      await send('/admin/login', 'POST', { password: pw });
      setPw(''); // don't keep it around
      onIn();
    } catch (err) {
      setError(err.message);
      setBusy(false);
      if (!reduced()) gsap.fromTo(card.current, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
    }
  };

  return (
    <main className="dk-in">
      <form className="dk-card" ref={card} onSubmit={submit} noValidate>
        <img src="/logo/sitecaliber-horizontal.svg" alt="SITECALIBER" height="26" />
        <h1>
          Your <em>desk</em>
        </h1>
        <p>Sign in to follow up on enquiries, add your work, look after reviews and see who is visiting.</p>
        <label>
          <span>Password</span>
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" autoFocus />
        </label>
        {error && (
          <p className="dk-err" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="dk-btn" disabled={busy}>
          {busy ? 'Checking…' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}

function Icon({ d }) {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Shell({ onOut, onAuthLost }) {
  const [route, setRoute] = useState(readHash);
  const [fresh, setFresh] = useState(0);
  const main = useRef(null);

  useEffect(() => {
    const on = () => setRoute(readHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  // The little number on "Enquiries": how many are still waiting for a reply.
  const refreshBadge = useCallback(() => {
    api('/desk/overview')
      .then((d) => setFresh(d.enquiries.fresh))
      .catch((e) => e.status === 401 && onAuthLost());
  }, [onAuthLost]);
  useEffect(refreshBadge, [refreshBadge]);

  const go = useCallback((page, filter, id) => {
    const parts = [page];
    if (filter || id) parts.push(filter || 'all');
    if (id) parts.push(id);
    const next = `#/${parts.join('/')}`;
    if (window.location.hash === next) setRoute(readHash());
    else window.location.hash = next;
    window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
  }, []);

  // A soft fade between pages.
  useLayoutEffect(() => {
    if (reduced() || !main.current) return;
    const tw = gsap.fromTo(main.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, ease: 'power2.out' });
    const stop = settle(tw);
    return () => {
      stop();
      tw.kill();
    };
  }, [route.page]);

  // The tab title shows waiting enquiries, so you notice from another tab.
  useEffect(() => {
    const name = PAGES.find((p) => p.id === route.page).label;
    document.title = `${fresh ? `(${fresh}) ` : ''}${name} · Desk`;
  }, [route.page, fresh]);

  return (
    <div className="dk">
      <header className="dk-top">
        <a href="#/overview" className="dk-logo" aria-label="Desk overview">
          <img src="/logo/sitecaliber-horizontal.svg" alt="SITECALIBER" height="22" />
        </a>
        <nav className="dk-nav" aria-label="Desk">
          {PAGES.map((p) => (
            <a key={p.id} href={`#/${p.id}`} className="dk-nav-a" aria-current={route.page === p.id ? 'page' : undefined}>
              <Icon d={p.icon} />
              <span>{p.label}</span>
              {p.id === 'enquiries' && fresh > 0 && (
                <b className="dk-badge" aria-label={`${fresh} new`}>
                  {fresh}
                </b>
              )}
            </a>
          ))}
        </nav>
        <div className="dk-top-r">
          <a className="dk-link" href="/" target="_blank" rel="noopener">
            View website
          </a>
          <button type="button" className="dk-link" onClick={onOut}>
            Sign out
          </button>
        </div>
      </header>

      <main className="dk-main" ref={main}>
        {route.page === 'overview' && <Overview go={go} onAuthLost={onAuthLost} />}
        {route.page === 'enquiries' && <Enquiries filter={route.filter} openId={route.id} onAuthLost={onAuthLost} onChange={refreshBadge} />}
        {route.page === 'work' && <WorkPage onAuthLost={onAuthLost} />}
        {route.page === 'reviews' && <ReviewsPage onAuthLost={onAuthLost} onChange={refreshBadge} />}
        {route.page === 'visitors' && <Visitors onAuthLost={onAuthLost} />}
      </main>
    </div>
  );
}

export default function Desk() {
  const [state, setState] = useState('checking'); // checking | out | in
  const [notice, setNotice] = useState('');

  // Already signed in? The server reads its own cookie and says.
  useEffect(() => {
    api('/admin/session')
      .then((s) => setState(s.signedIn ? 'in' : 'out'))
      .catch(() => setState('out'));
  }, []);

  const onAuthLost = useCallback(() => {
    setNotice('You were signed out. Sign in again to carry on.');
    setState('out');
  }, []);

  const onOut = useCallback(() => {
    send('/admin/logout', 'POST').catch(() => {});
    setNotice('');
    setState('out');
  }, []);

  if (state === 'checking') return <main className="dk-in" aria-busy="true" />;
  if (state === 'out')
    return (
      <>
        {notice && (
          <p className="dk-notice" role="status">
            {notice}
          </p>
        )}
        <SignIn
          onIn={() => {
            setNotice('');
            setState('in');
          }}
        />
      </>
    );
  return <Shell onOut={onOut} onAuthLost={onAuthLost} />;
}
