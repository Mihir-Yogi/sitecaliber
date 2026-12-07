import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { BarList, DayBars, num, useRise } from './ui.jsx';
import { NOT_ME } from '../track.js';

const RANGES = [7, 30, 90];
const REF_NAMES = { direct: 'Typed the address or a saved link', google: 'Google', facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', bing: 'Bing', duckduckgo: 'DuckDuckGo', yahoo: 'Yahoo' };

const notMe = () => {
  try {
    return localStorage.getItem(NOT_ME) === '1';
  } catch {
    return false;
  }
};

// How many people visit, where they come from, and how many get in touch.
// Counted anonymously: no cookies and nothing that identifies anyone.
export default function Visitors({ onAuthLost }) {
  const [days, setDays] = useState(30);
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [mine, setMine] = useState(notMe);
  const root = useRef(null);
  useRise(root, [!!d]);

  useEffect(() => {
    let live = true;
    api(`/desk/stats?days=${days}`)
      .then((o) => live && setD(o))
      .catch((e) => live && (e.status === 401 ? onAuthLost() : setError(e.message)));
    return () => {
      live = false;
    };
  }, [days, onAuthLost]);

  const toggleMine = () => {
    const next = !mine;
    try {
      if (next) localStorage.setItem(NOT_ME, '1');
      else localStorage.removeItem(NOT_ME);
      setMine(next);
    } catch {
      setError('This browser blocks saving the setting.');
    }
  };

  if (!d) return error ? <p className="dk-err" role="alert">{error}</p> : <div className="dk-loading" aria-busy="true" />;

  const t = d.totals;
  const rate = t.visitors ? Math.round((t.enquiries / t.visitors) * 1000) / 10 : 0;

  return (
    <div ref={root}>
      <header className="dk-head" data-rise>
        <p className="dk-tag">Visitors</p>
        <h1>
          Who's <em>visiting</em>
        </h1>
        <p className="dk-sub">Counted anonymously, without cookies. Search engines and link previews are left out, so these are real people.</p>
      </header>

      <div className="dk-bar-row" data-rise>
        <div className="dk-tabs" role="tablist" aria-label="Time range">
          {RANGES.map((n) => (
            <button key={n} type="button" role="tab" aria-selected={days === n} className="dk-tab" onClick={() => setDays(n)}>
              Last {n} days
            </button>
          ))}
        </div>
      </div>

      {error && <p className="dk-err" role="alert">{error}</p>}

      <div className="dk-kpis is-flat" data-rise>
        <div className="dk-kpi">
          <span className="dk-kpi-l">Visitors</span>
          <strong>{num(t.visitors)}</strong>
          <span className="dk-chg">{num(t.views)} page views</span>
        </div>
        <div className="dk-kpi">
          <span className="dk-kpi-l">Got in touch</span>
          <strong>{num(t.contacts)}</strong>
          <span className="dk-chg">taps on WhatsApp, email or call</span>
        </div>
        <div className="dk-kpi">
          <span className="dk-kpi-l">Enquiries sent</span>
          <strong>{num(t.enquiries)}</strong>
          <span className="dk-chg">briefs and estimates</span>
        </div>
        <div className="dk-kpi">
          <span className="dk-kpi-l">Enquiry rate</span>
          <strong>{rate}%</strong>
          <span className="dk-chg">of visitors sent an enquiry</span>
        </div>
      </div>

      <section className="dk-block" data-rise>
        <DayBars key={days} series={d.series} field="visitors" label="Visitors per day" />
      </section>

      <div className="dk-three" data-rise>
        <section className="dk-block">
          <h2 className="dk-h2">Where they came from</h2>
          <BarList rows={d.refs.map((r) => ({ name: REF_NAMES[r.name] || r.name, n: r.n }))} empty="No visits in this period yet." />
        </section>
        <section className="dk-block">
          <h2 className="dk-h2">Phone or computer</h2>
          <BarList
            rows={[
              { name: 'Phone or tablet', n: d.devices.mobile },
              { name: 'Computer', n: d.devices.desktop },
            ].sort((a, b) => b.n - a.n)}
            empty="No visits in this period yet."
          />
        </section>
        <section className="dk-block">
          <h2 className="dk-h2">How they got in touch</h2>
          <BarList
            rows={[
              { name: 'WhatsApp', n: d.contacts.whatsapp },
              { name: 'Email', n: d.contacts.email },
              { name: 'Call', n: d.contacts.call },
            ].sort((a, b) => b.n - a.n)}
            empty="No taps in this period yet."
          />
        </section>
      </div>

      <section className="dk-block dk-me" data-rise>
        <div>
          <h2 className="dk-h2">Your own visits</h2>
          <p className="dk-muted">
            {mine
              ? 'Your visits from this browser are not counted.'
              : 'Your visits from this browser are counted like anyone else’s. Turn this on so checking your own site doesn’t inflate the numbers.'}
          </p>
        </div>
        <button type="button" role="switch" aria-checked={mine} className="dk-switch" onClick={toggleMine}>
          <span aria-hidden="true" />
          Don't count me
        </button>
      </section>
    </div>
  );
}
