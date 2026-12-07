import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { Change, DayBars, Empty, STATUS, Stars, ago, num, rupees, useRise } from './ui.jsx';

const greeting = () => {
  const h = Number(new Date().toLocaleString('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

const SOURCE = { brief: 'Project brief', estimate: 'Cost estimate' };

// The first page: what needs you today, and how the site is doing this week.
export default function Overview({ go, onAuthLost }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const root = useRef(null);
  useRise(root, [!!d]);

  useEffect(() => {
    api('/desk/overview')
      .then(setD)
      .catch((e) => (e.status === 401 ? onAuthLost() : setError(e.message)));
  }, [onAuthLost]);

  if (error) return <p className="dk-err" role="alert">{error}</p>;
  if (!d) return <div className="dk-loading" aria-busy="true" />;

  const fresh = d.enquiries.fresh;

  return (
    <div ref={root}>
      <header className="dk-head" data-rise>
        <p className="dk-tag">Overview</p>
        <h1>
          {greeting()}, <em>Mihir.</em>
        </h1>
        <p className="dk-sub">
          {fresh
            ? `${fresh} new ${fresh === 1 ? 'enquiry is' : 'enquiries are'} waiting for a reply.`
            : 'You are all caught up. No new enquiries are waiting.'}
        </p>
      </header>

      <div className="dk-kpis" data-rise>
        <button type="button" className="dk-kpi" onClick={() => go('enquiries', 'new')}>
          <span className="dk-kpi-l">New enquiries</span>
          <strong>{num(fresh)}</strong>
          <span className="dk-chg">{d.enquiries.talking} in conversation</span>
        </button>
        <button type="button" className="dk-kpi" onClick={() => go('visitors')}>
          <span className="dk-kpi-l">Visitors, last 7 days</span>
          <strong>{num(d.visitors.now)}</strong>
          <Change value={d.visitors.change} />
        </button>
        <button type="button" className="dk-kpi" onClick={() => go('visitors')}>
          <span className="dk-kpi-l">WhatsApp, email and call taps</span>
          <strong>{num(d.contacts.now)}</strong>
          <Change value={d.contacts.change} />
        </button>
        <button type="button" className="dk-kpi" onClick={() => go('enquiries', 'won')}>
          <span className="dk-kpi-l">Won this month</span>
          <strong>{rupees(d.enquiries.wonMonth)}</strong>
          <span className="dk-chg">{d.enquiries.month} {d.enquiries.month === 1 ? 'enquiry' : 'enquiries'} this month</span>
        </button>
      </div>

      <section className="dk-block" data-rise>
        <DayBars series={d.week} field="visitors" label="Visitors per day, last 7 days" height={160} />
      </section>

      <div className="dk-two">
        <section className="dk-block" data-rise>
          <div className="dk-block-head">
            <h2>Latest enquiries</h2>
            <button type="button" className="dk-link dk-small" onClick={() => go('enquiries')}>
              See all
            </button>
          </div>
          {d.enquiries.latest.length ? (
            <ul className="dk-mini">
              {d.enquiries.latest.map((e) => (
                <li key={e.id}>
                  <button type="button" onClick={() => go('enquiries', 'all', e.id)}>
                    <span className="dk-mini-main">
                      <b>{e.name || e.business || SOURCE[e.source]}</b>
                      <small>
                        {SOURCE[e.source]}
                        {e.total ? ` · ${rupees(e.total)}` : ''} · {ago(e.date)}
                      </small>
                    </span>
                    <span className={`dk-status is-${e.status}`}>{STATUS[e.status]}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No enquiries yet.">When someone sends a project brief or an estimate from your website, it shows up here.</Empty>
          )}
        </section>

        <section className="dk-block" data-rise>
          <div className="dk-block-head">
            <h2>Reviews</h2>
            <button type="button" className="dk-link dk-small" onClick={() => go('reviews')}>
              Manage
            </button>
          </div>
          {d.reviews.count > 0 && (
            <p className="dk-score">
              <strong>{d.reviews.average.toFixed(1)}</strong>
              <Stars value={d.reviews.average} />
              <span>
                {d.reviews.count} live {d.reviews.count === 1 ? 'review' : 'reviews'}
              </span>
            </p>
          )}
          {d.reviews.latest.length ? (
            <ul className="dk-mini">
              {d.reviews.latest.map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => go('reviews')}>
                    <span className="dk-mini-main">
                      <b>{r.name}</b>
                      <small className="dk-clip">“{r.text}”</small>
                    </span>
                    <Stars value={r.rating} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No reviews yet.">Share your website with happy clients and ask them to leave one.</Empty>
          )}
        </section>
      </div>
    </div>
  );
}

