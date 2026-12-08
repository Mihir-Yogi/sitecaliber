import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { api, send } from './api.js';
import { Empty, STATUS, ago, reduced, rupees, settle, useRise, when } from './ui.jsx';

const SOURCE = { brief: 'Project brief', estimate: 'Cost estimate' };
const VIA = { whatsapp: 'WhatsApp', email: 'email' };
const ORDER = ['new', 'talking', 'won', 'lost'];
const HINT = {
  new: 'Not replied to yet.',
  talking: 'You are in conversation.',
  won: 'They said yes. Add what the project is worth.',
  lost: 'It did not go ahead.',
};

// Every project brief and estimate sent from the website, to follow up one by one.
export default function Enquiries({ filter: startFilter = 'all', openId, onAuthLost, onChange }) {
  const [list, setList] = useState(null);
  const [filter, setFilter] = useState(startFilter);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(openId || null);
  const [error, setError] = useState('');
  const root = useRef(null);
  useRise(root, [!!list]);

  const fail = (e) => (e.status === 401 ? onAuthLost() : setError(e.message));

  useEffect(() => {
    api('/enquiries')
      .then((o) => setList(o.enquiries))
      .catch(fail);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => setFilter(startFilter), [startFilter]);
  useEffect(() => {
    if (openId) setSel(openId);
  }, [openId]);

  const counts = useMemo(() => {
    const c = { all: list?.length || 0 };
    for (const s of ORDER) c[s] = list?.filter((e) => e.status === s).length || 0;
    return c;
  }, [list]);

  const shown = useMemo(() => {
    if (!list) return [];
    const words = q.trim().toLowerCase();
    return list.filter(
      (e) =>
        (filter === 'all' || e.status === filter) &&
        (!words || [e.name, e.business, e.plan, e.notes, ...e.details.map((d) => d.value)].join(' ').toLowerCase().includes(words))
    );
  }, [list, filter, q]);

  const current = list?.find((e) => e.id === sel) || null;

  const update = async (id, patch) => {
    setError('');
    setList((l) => l.map((e) => (e.id === id ? { ...e, ...patch } : e))); // feels instant
    try {
      const out = await send(`/enquiries/${id}`, 'PATCH', patch);
      setList((l) => l.map((e) => (e.id === id ? out.enquiry : e)));
      onChange?.();
    } catch (e) {
      fail(e);
    }
  };

  const remove = async (id) => {
    try {
      await send(`/enquiries/${id}`, 'DELETE');
      setList((l) => l.filter((e) => e.id !== id));
      setSel(null);
      onChange?.();
    } catch (e) {
      fail(e);
    }
  };

  if (!list) return error ? <p className="dk-err" role="alert">{error}</p> : <div className="dk-loading" aria-busy="true" />;

  return (
    <div ref={root}>
      <header className="dk-head" data-rise>
        <p className="dk-tag">Enquiries</p>
        <h1>
          Your <em>enquiries</em>
        </h1>
        <p className="dk-sub">
          Every project brief and cost estimate sent from your website. The chat itself happens on WhatsApp or email; keep track of each one here.
        </p>
      </header>

      <div className="dk-bar-row" data-rise>
        <div className="dk-tabs" role="tablist" aria-label="Filter enquiries">
          {['all', ...ORDER].map((s) => (
            <button key={s} type="button" role="tab" aria-selected={filter === s} className="dk-tab" onClick={() => setFilter(s)}>
              {s === 'all' ? 'All' : STATUS[s]} <span>{counts[s]}</span>
            </button>
          ))}
        </div>
        <div className="dk-tools">
          <label className="dk-search">
            <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
              <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search enquiries" aria-label="Search enquiries" />
          </label>
          {list.length > 0 && (
            <a className="dk-act" href="/api/enquiries/export.csv" download>
              Download as spreadsheet
            </a>
          )}
        </div>
      </div>

      {error && <p className="dk-err" role="alert">{error}</p>}

      {!list.length ? (
        <Empty title="No enquiries yet.">
          When a visitor taps “Send on WhatsApp” or “Send by email” on the project brief or the cost estimator, a copy lands here so nothing slips
          through.
        </Empty>
      ) : (
        <div className={`dk-split${current ? ' has-sel' : ''}`} data-rise>
          <ul className="dk-elist" aria-label="Enquiries">
            {shown.map((e) => (
              <li key={e.id}>
                <button type="button" className={`dk-erow${sel === e.id ? ' is-sel' : ''}`} onClick={() => setSel(e.id)} aria-current={sel === e.id}>
                  <span className="dk-erow-top">
                    <b>{e.name || e.business || 'No name given'}</b>
                    <span className={`dk-status is-${e.status}`}>{STATUS[e.status]}</span>
                  </span>
                  <span className="dk-erow-sub">
                    {SOURCE[e.source]}
                    {e.total ? ` · ${rupees(e.total)}` : ''}
                    {e.business && e.name ? ` · ${e.business}` : ''}
                  </span>
                  <small>{ago(e.date)}</small>
                </button>
              </li>
            ))}
            {!shown.length && <li className="dk-muted dk-pad">Nothing matches.</li>}
          </ul>

          {current ? (
            <Detail key={current.id} e={current} onUpdate={update} onDelete={remove} onClose={() => setSel(null)} />
          ) : (
            <div className="dk-detail is-blank">
              <p className="dk-muted">Choose an enquiry to see the full brief.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Detail({ e, onUpdate, onDelete, onClose }) {
  const [notes, setNotes] = useState(e.notes || '');
  const [saved, setSaved] = useState('');
  const [value, setValue] = useState(e.value ? String(e.value) : '');
  const [asking, setAsking] = useState(false);
  const panel = useRef(null);
  const timer = useRef(null);

  useLayoutEffect(() => {
    if (reduced() || !panel.current) return;
    const tw = gsap.from(panel.current.children, { y: 14, autoAlpha: 0, duration: 0.5, ease: 'power3.out', stagger: 0.04 });
    const stop = settle(tw);
    return () => {
      stop();
      tw.revert();
    };
  }, []);

  // Notes save by themselves a moment after you stop typing.
  const saveNotes = (v) => {
    clearTimeout(timer.current);
    if (v === (e.notes || '')) return;
    setSaved('Saving…');
    onUpdate(e.id, { notes: v }).then(() => setSaved('Saved'));
  };
  const typeNotes = (v) => {
    setNotes(v);
    setSaved('');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => saveNotes(v), 900);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const saveValue = () => {
    const n = Math.round(Number(String(value).replace(/[^\d.]/g, '')) || 0);
    if (n !== (e.value || 0)) onUpdate(e.id, { value: n });
  };

  return (
    <article className="dk-detail" ref={panel} aria-label={`Enquiry from ${e.name || 'a visitor'}`}>
      <div className="dk-detail-top">
        <button type="button" className="dk-link dk-back" onClick={onClose}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M10 3.5L5.5 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          All enquiries
        </button>
        <span className="dk-muted dk-small">
          {SOURCE[e.source]} · sent by {VIA[e.via]} · {when(e.date)}
        </span>
      </div>

      <h2 className="dk-detail-name">{e.name || 'No name given'}</h2>
      {e.business && <p className="dk-detail-biz">{e.business}</p>}

      <div className="dk-field">
        <span className="dk-label">Status</span>
        <div className="dk-seg" role="radiogroup" aria-label="Status">
          {ORDER.map((s) => (
            <button key={s} type="button" role="radio" aria-checked={e.status === s} className={`dk-seg-b is-${s}`} onClick={() => e.status !== s && onUpdate(e.id, { status: s })}>
              {STATUS[s]}
            </button>
          ))}
        </div>
        <small className="dk-muted">{HINT[e.status]}</small>
      </div>

      {e.status === 'won' && (
        <label className="dk-field">
          <span className="dk-label">Project value</span>
          <span className="dk-money">
            <span aria-hidden="true">₹</span>
            <input inputMode="numeric" value={value} placeholder={e.total ? String(e.total) : '0'} onChange={(ev) => setValue(ev.target.value.replace(/[^\d]/g, ''))} onBlur={saveValue} onKeyDown={(ev) => ev.key === 'Enter' && ev.currentTarget.blur()} aria-label="Project value in rupees" />
          </span>
        </label>
      )}

      <div className="dk-field">
        <span className="dk-label">What they sent</span>
        <dl className="dk-dl">
          {e.details.map((d) => (
            <div key={d.label}>
              <dt>{d.label}</dt>
              <dd>{d.value}</dd>
            </div>
          ))}
          {(e.plan || e.total > 0) && (
            <div>
              <dt>{e.source === 'estimate' ? 'Estimate' : 'Suggested plan'}</dt>
              <dd>{[e.plan, e.total ? rupees(e.total) : ''].filter(Boolean).join(' · ')}</dd>
            </div>
          )}
        </dl>
      </div>

      <label className="dk-field">
        <span className="dk-label">
          Your notes <small className="dk-saved" aria-live="polite">{saved}</small>
        </span>
        <textarea rows={4} value={notes} onChange={(ev) => typeNotes(ev.target.value)} onBlur={() => saveNotes(notes)} placeholder="Call back on Monday, sent the quote, wants a logo too…" />
      </label>

      <div className="dk-acts">
        {asking ? (
          <>
            <span className="dk-ask">Delete this enquiry for good?</span>
            <button key="cancel" type="button" className="dk-act" onClick={() => setAsking(false)}>
              Cancel
            </button>
            <button key="confirm" type="button" className="dk-act is-danger" onClick={() => onDelete(e.id)}>
              Yes, delete
            </button>
          </>
        ) : (
          <button key="delete" type="button" className="dk-act is-quiet" onClick={() => setAsking(true)}>
            Delete enquiry
          </button>
        )}
      </div>
    </article>
  );
}
