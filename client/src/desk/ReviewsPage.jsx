import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { api, send } from './api.js';
import { Empty, Stars, reduced, settle, useRise, when } from './ui.jsx';

// Reviews written on the website. They go live straight away; hide or delete any you don't want.
export default function ReviewsPage({ onAuthLost, onChange }) {
  const [list, setList] = useState(null);
  const [view, setView] = useState('all');
  const [error, setError] = useState('');
  const root = useRef(null);
  const listEl = useRef(null);
  useRise(root, [!!list]);

  const fail = (e) => (e.status === 401 ? onAuthLost() : setError(e.message));

  useEffect(() => {
    api('/reviews/all')
      .then((o) => setList(o.reviews))
      .catch(fail);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const live = (list || []).filter((r) => r.status !== 'hidden');
  const avg = live.length ? (live.reduce((t, r) => t + r.rating, 0) / live.length).toFixed(1) : '';
  const shown = useMemo(
    () => (list || []).filter((r) => (view === 'all' ? true : view === 'live' ? r.status !== 'hidden' : r.status === 'hidden')),
    [list, view]
  );

  // Rows rise in when the view changes.
  useLayoutEffect(() => {
    if (reduced() || !listEl.current) return;
    const tw = gsap.from(listEl.current.querySelectorAll('.dk-row'), { y: 16, autoAlpha: 0, duration: 0.55, ease: 'expo.out', stagger: 0.04 });
    const stop = settle(tw);
    return () => {
      stop();
      tw.revert();
    };
  }, [view]);

  const onStatus = async (id, status) => {
    setError('');
    try {
      const out = await send(`/reviews/${id}`, 'PATCH', { status });
      setList((l) => l.map((r) => (r.id === id ? { ...r, status: out.review?.status ?? status } : r)));
      onChange?.();
    } catch (e) {
      fail(e);
    }
  };

  const onDelete = async (id) => {
    setError('');
    try {
      await send(`/reviews/${id}`, 'DELETE');
      const el = listEl.current?.querySelector(`[data-id="${id}"]`);
      const drop = () => setList((l) => l.filter((r) => r.id !== id));
      if (el && !reduced()) gsap.to(el, { height: 0, autoAlpha: 0, paddingTop: 0, paddingBottom: 0, duration: 0.45, ease: 'power3.inOut', onComplete: drop });
      else drop();
      onChange?.();
    } catch (e) {
      fail(e);
    }
  };

  if (!list) return error ? <p className="dk-err" role="alert">{error}</p> : <div className="dk-loading" aria-busy="true" />;

  const tabs = [
    ['all', 'All', list.length],
    ['live', 'Live', live.length],
    ['hidden', 'Hidden', list.length - live.length],
  ];

  return (
    <div ref={root}>
      <header className="dk-head" data-rise>
        <p className="dk-tag">Reviews</p>
        <h1>
          Your <em>reviews</em>
        </h1>
        <p className="dk-sub">
          {live.length ? `${live.length} live on the website · average ${avg} stars.` : 'Nothing live on the website right now.'} New reviews go
          live straight away; hide or delete any you don't want.
        </p>
      </header>

      <div className="dk-bar-row" data-rise>
        <div className="dk-tabs" role="tablist" aria-label="Filter reviews">
          {tabs.map(([id, label, n]) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} className="dk-tab" onClick={() => setView(id)}>
              {label} <span>{n}</span>
            </button>
          ))}
        </div>
        <a className="dk-act" href="/#reviews" target="_blank" rel="noopener">
          See them on the website
        </a>
      </div>

      {error && <p className="dk-err" role="alert">{error}</p>}

      {shown.length ? (
        <ul className="dk-list" ref={listEl}>
          {shown.map((r) => (
            <Row key={r.id} r={r} onStatus={onStatus} onDelete={onDelete} />
          ))}
        </ul>
      ) : (
        <Empty title={list.length ? 'Nothing here.' : 'No reviews yet.'}>
          {list.length ? null : 'They will show up here as soon as someone writes one on your website.'}
        </Empty>
      )}
    </div>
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
