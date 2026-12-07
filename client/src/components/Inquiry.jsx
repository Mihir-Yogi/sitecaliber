import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import '../showcase/showcase.css'; // shared section heading styles
import '../inquiry/inquiry.css';
import { saveEnquiry } from '../track.js';

gsap.registerPlugin(ScrollTrigger);

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const digits = (s = '') => s.replace(/\D/g, '');
const rupees = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

const Arrow = ({ back }) => (
  <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
    <path d={back ? 'M10 3.5L5.5 8l4.5 4.5' : 'M6 3.5L10.5 8 6 12.5'} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Tick = () => (
  <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
    <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Suggest the plan that fits the answers best.
function suggest(a, plans) {
  const find = (id) => plans.find((p) => p.id === id);
  const feats = (a.features || []).join(' ');
  const budget = a.budget || '';
  if (/store/i.test(a.type || '') || /payments|catalogue/i.test(feats) || /20,000 or more/.test(budget)) return find('ecommerce');
  if (/booking/i.test(a.type || '') || /admin|booking|billing|blog|language/i.test(feats) || /10,000 – ₹20,000/.test(budget)) return find('business');
  return find('starter') || plans[0];
}

// Start a project: a few one-tap questions, one at a time, that end in a
// tidy project brief (with a suggested plan) sent on WhatsApp or email.
export default function Inquiry({ data, contact = {}, plans = [] }) {
  const steps = data.steps || [];
  const n = steps.length;
  const [at, setAt] = useState(0); // question index; n = the brief
  const [a, setA] = useState({ features: [] });
  const root = useRef(null);
  const stage = useRef(null);
  const bar = useRef(null);
  const dir = useRef(1);
  const auto = useRef(null);

  const q = steps[at];
  const answered = (s) => {
    if (!s) return true;
    if (s.kind === 'one') return !!a[s.id];
    if (s.kind === 'many') return (a.features || []).length > 0;
    if (s.kind === 'business') return !!a.businessType;
    if (s.kind === 'you') return !!(a.name || '').trim();
    return true;
  };

  const go = (i) => {
    clearTimeout(auto.current);
    const k = Math.max(0, Math.min(n, i));
    dir.current = k >= at ? 1 : -1;
    setAt(k);
  };
  const next = () => answered(q) && go(at + 1);

  // Single-choice questions move on by themselves after a short beat.
  const pickOne = (id, v) => {
    setA((x) => ({ ...x, [id]: v }));
    clearTimeout(auto.current);
    auto.current = setTimeout(() => { dir.current = 1; setAt((i) => Math.min(n, i + 1)); }, reduced() ? 0 : 380);
  };
  const toggleMany = (v) => setA((x) => {
    const f = new Set(x.features || []);
    f.has(v) ? f.delete(v) : f.add(v);
    return { ...x, features: [...f] };
  });

  // Each question slides in from the direction you're travelling; the bar fills.
  useLayoutEffect(() => {
    const el = stage.current;
    gsap.to(bar.current, { scaleX: Math.min(1, at / n), duration: reduced() ? 0 : 0.6, ease: 'power3.out' });
    if (!el || reduced()) return;
    const tl = gsap.timeline();
    tl.from(el.querySelectorAll('.iq-in'), { x: 28 * dir.current, autoAlpha: 0, duration: 0.5, ease: 'power3.out', stagger: 0.04 });
    tl.from(el.querySelectorAll('.iq-chip, .iq-row'), { y: 10, autoAlpha: 0, duration: 0.4, ease: 'power2.out', stagger: 0.03 }, 0.08);
    return () => tl.progress(1).kill();
  }, [at, n]);

  useEffect(() => () => clearTimeout(auto.current), []);

  // Section arrival.
  useEffect(() => {
    if (reduced()) return;
    const ctx = gsap.context(() => {
      gsap.from('.sc-head > *', {
        y: 30, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.08,
        scrollTrigger: { trigger: '.sc-head', start: 'top 88%', once: true },
      });
      gsap.from('.iq-box', {
        y: 40, autoAlpha: 0, duration: 1.1, ease: 'expo.out',
        scrollTrigger: { trigger: '.iq-box', start: 'top 88%', once: true },
      });
    }, root.current);
    return () => ctx.revert();
  }, []);

  // A small press on any chip.
  const pop = (e) => !reduced() && gsap.fromTo(e.currentTarget, { scale: 0.94 }, { scale: 1, duration: 0.45, ease: 'back.out(3)' });

  const plan = at === n ? suggest(a, plans) : null;
  const rows = [
    ['Website', a.type],
    ['Business', [a.businessName, a.businessType].filter(Boolean).join(' · ')],
    ['Features', (a.features || []).join(', ')],
    ['Budget', a.budget],
    ['Launch', a.launch],
    ['Name', a.name],
    ['Notes', a.note],
  ].filter(([, v]) => v && String(v).trim());

  const message = [
    'Hi, here is my project brief:',
    ...rows.map(([k, v]) => `• ${k}: ${v}`),
    plan ? `• Suggested plan: ${plan.name} (${rupees(plan.price)})` : '',
  ].filter(Boolean).join('\n');
  const wa = digits(contact.whatsapp);
  const waHref = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(message)}` : null;
  const mailHref = contact.email
    ? `mailto:${contact.email}?subject=${encodeURIComponent(`Project brief${a.businessName ? ` – ${a.businessName}` : ''}`)}&body=${encodeURIComponent(message)}`
    : null;

  // The brief also goes to the owner's desk when it is sent.
  const send = (via) =>
    saveEnquiry({
      source: 'brief',
      via,
      name: a.name,
      business: a.businessName,
      details: rows.map(([label, value]) => ({ label, value })),
      plan: plan?.name,
      total: plan?.price,
    });

  if (!n) return null;

  const chip = (label, on, onClick) => (
    <button key={label} type="button" className={`iq-chip${on ? ' is-on' : ''}`} aria-pressed={on} onClick={(e) => { pop(e); onClick(); }}>
      <span className="iq-box-tick" aria-hidden="true">{on && <Tick />}</span>
      {label}
    </button>
  );

  return (
    <section className="iq" id="start" ref={root} aria-labelledby="inquiry-title">
      <header className="sc-head">
        <p className="sc-tag">{data.tagline}</p>
        <h2 id="inquiry-title">
          {data.headline.before} <em>{data.headline.accent}</em> {data.headline.after}
        </h2>
        <p className="sc-sub">{data.subline}</p>
      </header>

      <div className="iq-box">
        <div className="iq-top">
          <span className="iq-count" aria-live="polite">
            {at < n ? <>Question {at + 1} <span>of {n}</span></> : <>All done</>}
          </span>
          <span className="iq-bar" aria-hidden="true"><i ref={bar} /></span>
        </div>

        <form
          className="iq-stage"
          ref={stage}
          key={at}
          onSubmit={(e) => { e.preventDefault(); next(); }}
        >
          {at < n && (
            <>
              <h3 className="iq-q iq-in">{q.q}</h3>
              {q.hint && <p className="iq-hint iq-in">{q.hint}</p>}

              {q.kind === 'one' && (
                <div className="iq-chips">{q.options.map((o) => chip(o, a[q.id] === o, () => pickOne(q.id, o)))}</div>
              )}

              {q.kind === 'many' && (
                <div className="iq-chips">{q.options.map((o) => chip(o, (a.features || []).includes(o), () => toggleMany(o)))}</div>
              )}

              {q.kind === 'business' && (
                <>
                  <input
                    className="iq-input iq-in"
                    type="text"
                    value={a.businessName || ''}
                    placeholder={q.placeholder}
                    aria-label={q.placeholder}
                    autoComplete="organization"
                    onChange={(e) => setA((x) => ({ ...x, businessName: e.target.value }))}
                  />
                  <div className="iq-chips">{q.options.map((o) => chip(o, a.businessType === o, () => setA((x) => ({ ...x, businessType: o }))))}</div>
                </>
              )}

              {q.kind === 'you' && (
                <>
                  <input
                    className="iq-input iq-in"
                    type="text"
                    value={a.name || ''}
                    placeholder={q.namePlaceholder}
                    aria-label={q.namePlaceholder}
                    autoComplete="name"
                    onChange={(e) => setA((x) => ({ ...x, name: e.target.value }))}
                  />
                  <textarea
                    className="iq-input iq-area iq-in"
                    rows={3}
                    value={a.note || ''}
                    placeholder={q.notePlaceholder}
                    aria-label={q.notePlaceholder}
                    onChange={(e) => setA((x) => ({ ...x, note: e.target.value }))}
                  />
                </>
              )}

              <div className="iq-nav iq-in">
                <button type="button" className="iq-back" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous question">
                  <Arrow back />
                </button>
                {q.kind !== 'one' && (
                  <button type="submit" className="iq-next" disabled={!answered(q)}>
                    {at === n - 1 ? 'See my brief' : 'Continue'}
                    <Arrow />
                  </button>
                )}
                {q.kind === 'one' && <span className="iq-tip">Tap an answer to continue</span>}
              </div>
            </>
          )}

          {at === n && (
            <div className="iq-brief">
              <h3 className="iq-q iq-in">{data.brief.title}</h3>
              <p className="iq-hint iq-in">{data.brief.note}</p>
              <dl className="iq-rows">
                {rows.map(([k, v]) => (
                  <div key={k} className="iq-row">
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              {plan && (
                <div className="iq-plan iq-in">
                  <span>Suggested plan</span>
                  <strong>
                    <i style={{ background: plan.dot }} aria-hidden="true" />
                    {plan.name} <em>{rupees(plan.price)}</em>
                  </strong>
                  <a href="#services">See what's included</a>
                </div>
              )}
              <div className="iq-send iq-in">
                {waHref && (
                  <a className="iq-wa" href={waHref} target="_blank" rel="noopener noreferrer" onClick={() => send('whatsapp')}>
                    <span className="iq-wa-ico" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
                      </svg>
                    </span>
                    Send on WhatsApp
                  </a>
                )}
                {mailHref && <a className="iq-mail" href={mailHref} onClick={() => send('email')}>Send by email</a>}
              </div>
              <div className="iq-nav iq-in">
                <button type="button" className="iq-back" onClick={() => go(n - 1)} aria-label="Back to the last question">
                  <Arrow back />
                </button>
                <button type="button" className="iq-edit" onClick={() => go(0)}>Edit answers</button>
              </div>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
