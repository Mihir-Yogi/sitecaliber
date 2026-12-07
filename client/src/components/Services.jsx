import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import '../showcase/showcase.css'; // shared section heading styles
import '../services/services.css';
import { saveEnquiry } from '../track.js';

gsap.registerPlugin(ScrollTrigger);

const rupees = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const digits = (s = '') => s.replace(/\D/g, '');
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const sum = (list) => list.reduce((t, x) => t + x.price, 0);
const offers = (type, f) => !type.offers || type.offers.includes(f.id);
const names = (list) => list.map((f) => f.name).reduce((a, n, i, all) => (i === 0 ? n : `${a}${i === all.length - 1 ? ' and ' : ', '}${n}`), '');

// Works out the estimate. A type with a bundle (Business plan) is used when
// that comes out cheaper than adding features one by one.
function estimate(est, plans, typeId, pages, picked, extras) {
  const type = est.types.find((t) => t.id === typeId) || est.types[0];
  const feats = est.features.filter((f) => offers(type, f) && (picked.has(f.id) || type.included?.includes(f.id)));
  const extraPages = (from) => Math.max(0, pages - from);

  const own = {
    plan: plans.find((p) => p.id === type.plan),
    base: type.base,
    covers: type.pages,
    paid: feats.filter((f) => !type.included?.includes(f.id)),
    included: feats.filter((f) => type.included?.includes(f.id)),
  };
  own.price = own.base + extraPages(own.covers) * est.pageCost + sum(own.paid);

  let pick = own;
  const bp = type.bundle && plans.find((p) => p.id === type.bundle.plan);
  if (bp) {
    const b = {
      plan: bp,
      base: bp.price,
      covers: type.bundle.pages,
      paid: feats.filter((f) => !type.bundle.features.includes(f.id)),
      included: feats.filter((f) => type.bundle.features.includes(f.id)),
      bundled: true,
    };
    b.price = b.base + extraPages(b.covers) * est.pageCost + sum(b.paid);
    if (b.price < own.price) pick = { ...b, saves: own.price - b.price };
  }

  const isFree = (a) => a.freeWith?.includes(pick.plan?.id);
  const total = pick.price + extras.reduce((t, a) => t + (isFree(a) ? 0 : a.price), 0);
  return { type, ...pick, extraPages: extraPages(pick.covers), isFree, total };
}

const Mark = ({ on, locked }) => (
  <span className="es-mark" aria-hidden="true">
    <svg viewBox="0 0 16 16" width="12" height="12">
      {on || locked ? (
        <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      )}
    </svg>
  </span>
);

const WaIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
  </svg>
);

// Services: a website cost estimator. Visitors pick a website type, the
// number of pages and the features they need, and get an estimated starting
// price (clearly marked as an estimate, not a quotation) they can send on
// WhatsApp. All motion is GSAP.
export default function Services({ data, contact }) {
  return data.estimator ? <Estimator data={data} contact={contact} /> : null;
}

function Estimator({ data, contact = {} }) {
  const { plans = [], addons = [], estimator: est } = data;
  const [typeId, setTypeId] = useState(est?.types[0]?.id);
  const [pages, setPages] = useState(est?.types[0]?.pages || 5);
  const [picked, setPicked] = useState(() => new Set());
  const [extraIds, setExtraIds] = useState(() => new Set());
  const [notice, setNotice] = useState(null); // what changed when the type changed
  const root = useRef(null);
  const totalEls = useRef([]);
  const shown = useRef({ total: 0 });

  const items = addons.flatMap((g) => g.items);
  const extras = items.filter((a) => extraIds.has(a.id));
  const r = estimate(est, plans, typeId, pages, picked, extras);
  const lockedIn = (f) => r.type.included?.includes(f.id);

  const chooseType = (t) => {
    if (t.id === typeId) return;
    // Untouched page count follows the new type; a count the visitor chose stays.
    const was = r.type.pages;
    const nextPages = pages === was ? t.pages : pages;
    setTypeId(t.id);
    setPages(nextPages);

    // Tell the visitor how their choices changed. Picks are kept, so a
    // feature left out here comes back if they switch back.
    const mine = est.features.filter((f) => picked.has(f.id));
    const out = mine.filter((f) => !offers(t, f));
    const nowIn = mine.filter((f) => offers(t, f) && t.included?.includes(f.id));
    const back = mine.filter((f) => offers(t, f) && !offers(r.type, f) && !t.included?.includes(f.id));
    const lines = [];
    if (t.included?.length) lines.push(`${t.included.length} features are included in the price.`);
    else if (nowIn.length) lines.push(`${names(nowIn)} ${nowIn.length === 1 ? 'is' : 'are'} now included.`);
    if (r.type.included?.length && !t.included?.length) lines.push(`Features included with the ${r.type.name.toLowerCase()} are now priced one by one; only the ones you picked stay selected.`);
    if (out.length) lines.push(`${names(out)} ${out.length === 1 ? "isn't" : "aren't"} offered for a ${t.name.toLowerCase()}, so ${out.length === 1 ? "it's" : "they're"} left out.`);
    if (back.length) lines.push(`${names(back)} ${back.length === 1 ? 'is' : 'are'} back in your estimate.`);
    if (nextPages !== pages) lines.push(`Pages set to ${nextPages}, the number included.`);
    setNotice({ id: Date.now(), type: t.name, lines });
  };

  const flip = (setter, id, el) => {
    let on = false;
    setter((prev) => {
      const next = new Set(prev);
      on = !next.has(id);
      on ? next.add(id) : next.delete(id);
      return next;
    });
    const mark = el.querySelector('.es-mark');
    if (mark && !reduced()) gsap.fromTo(mark, { scale: 0.7, rotation: on ? -90 : 90 }, { scale: 1, rotation: 0, duration: 0.5, ease: 'back.out(2.5)' });
  };

  const setPagesSafe = (n) => setPages(Math.min(est.maxPages, Math.max(1, Math.round(n) || 1)));

  // The ready-written WhatsApp / email message.
  const featNames = [...r.included, ...r.paid].map((f) => f.name);
  const message = [
    "Hi Mihir, I used the cost estimator on your website.",
    `Website type: ${r.type.name}`,
    `Pages: ${pages}`,
    featNames.length ? `Features: ${featNames.join(', ')}` : null,
    extras.length ? `Extras: ${extras.map((a) => `${a.name}${a.note ? ` (${a.note})` : ''}`).join(', ')}` : null,
    `Estimated starting price: ${rupees(r.total)}`,
    "I understand this is an estimate, not a final quotation. Can we talk?",
  ].filter(Boolean).join('\n');
  const wa = digits(contact.whatsapp);
  const waHref = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(message)}` : null;
  const mailHref = contact.email
    ? `mailto:${contact.email}?subject=${encodeURIComponent('Website estimate')}&body=${encodeURIComponent(message)}`
    : null;

  // The estimate also goes to the owner's desk when it is sent.
  const send = (via) =>
    saveEnquiry({
      source: 'estimate',
      via,
      details: [
        { label: 'Website', value: r.type.name },
        { label: 'Pages', value: String(pages) },
        featNames.length && { label: 'Features', value: featNames.join(', ') },
        extras.length && { label: 'Extras', value: extras.map((a) => `${a.name}${a.note ? ` (${a.note})` : ''}`).join(', ') },
      ].filter(Boolean),
      total: r.total,
    });

  // Section arrival: heading, steps and summary rise in.
  useEffect(() => {
    if (reduced()) return;
    const ctx = gsap.context(() => {
      gsap.from('.sc-head > *', {
        y: 30, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.08,
        scrollTrigger: { trigger: '.sc-head', start: 'top 88%', once: true },
      });
      gsap.utils.toArray('.es-step').forEach((s) => {
        gsap.from(s, {
          y: 40, autoAlpha: 0, duration: 1, ease: 'expo.out',
          scrollTrigger: { trigger: s, start: 'top 88%', once: true },
        });
      });
      gsap.from('.es-sum', {
        y: 40, autoAlpha: 0, duration: 1.1, ease: 'expo.out',
        scrollTrigger: { trigger: '.es-sum', start: 'top 90%', once: true },
      });
    }, root.current);
    return () => ctx.revert();
  }, []);

  // Every estimate on the page rolls to its new value together.
  useEffect(() => {
    const o = shown.current;
    const tw = gsap.to(o, {
      total: r.total,
      duration: reduced() || o.total === 0 ? 0 : 0.6,
      ease: 'power3.out',
      onUpdate: () => totalEls.current.forEach((el) => el && (el.textContent = rupees(o.total))),
    });
    return () => tw.kill();
  }, [r.total]);

  // When the type changes, the feature list and the note react: rows settle
  // in one after another and newly included features get a small pop.
  useEffect(() => {
    if (!notice || reduced()) return;
    const el = root.current;
    const ctx = gsap.context(() => {
      gsap.fromTo('.es-feats .es-chip', { autoAlpha: 0, x: -10 },
        { autoAlpha: 1, x: 0, duration: 0.45, ease: 'power2.out', stagger: 0.035, overwrite: true });
      gsap.fromTo('.es-chip.is-locked .es-mark', { scale: 0.6 }, { scale: 1, duration: 0.5, ease: 'back.out(2.5)', stagger: 0.035, delay: 0.1 });
      gsap.fromTo('.es-notice', { autoAlpha: 0, y: -6 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' });
      gsap.fromTo('.es-count strong', { y: -8, autoAlpha: 0.3 }, { y: 0, autoAlpha: 1, duration: 0.45, ease: 'power2.out' });
    }, el);
    return () => ctx.kill();
  }, [notice]);

  // Phones: a small running estimate beside each step heading (no sticky bar).
  const running = (i) => (
    <span className="es-run" aria-hidden="true">
      <small>Estimate</small>
      <b ref={(el) => (totalEls.current[i] = el)}>{rupees(r.total)}</b>
    </span>
  );

  const pct = ((pages - 1) / (est.maxPages - 1)) * 100;

  return (
    <section className="sv" id="services" ref={root} aria-labelledby="services-title">
      <header className="sc-head">
        <p className="sc-tag">{data.tagline}</p>
        <h2 id="services-title">
          {data.headline.before} <em>{data.headline.accent}</em> {data.headline.after}
        </h2>
        <p className="sc-sub">{data.subline}</p>
      </header>

      <div className="es">
        <div className="es-steps">
          {/* 01 — Website type */}
          <fieldset className="es-step">
            <legend className="es-h">
              <span className="es-n">01</span>
              <span className="es-t">What kind of website?</span>
            </legend>
            <div className="es-seg" role="radiogroup" aria-label="Website type">
              {est.types.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={t.id === typeId}
                  className={`es-seg-b${t.id === typeId ? ' is-on' : ''}`}
                  onClick={() => chooseType(t)}
                >
                  {t.name}
                </button>
              ))}
            </div>
            <p className="es-desc">{r.type.desc}.</p>
            <p className="es-inc">
              <b>Every website includes:</b> {est.included.join(', ')}.
            </p>
          </fieldset>

          {/* 02 — Pages */}
          <fieldset className="es-step">
            <legend className="es-h">
              <span className="es-n">02</span>
              <span className="es-t">How many pages?</span>
              {running(1)}
            </legend>
            <div className="es-pages">
              <button type="button" className="es-pm" aria-label="One page fewer" onClick={() => setPagesSafe(pages - 1)} disabled={pages <= 1}>
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8h10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
              </button>
              <p className="es-count" aria-live="polite">
                <strong>{pages}</strong> {pages === 1 ? 'page' : 'pages'}
              </p>
              <button type="button" className="es-pm" aria-label="One page more" onClick={() => setPagesSafe(pages + 1)} disabled={pages >= est.maxPages}>
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
              </button>
              <input
                className="es-range"
                type="range"
                min="1"
                max={est.maxPages}
                value={pages}
                onChange={(e) => setPagesSafe(+e.target.value)}
                aria-label="Number of pages"
                style={{ '--p': `${pct}%` }}
              />
            </div>
            <p className="es-hint">
              Up to {r.covers} pages included. Home, About, Services and Contact each count as a page.
            </p>
          </fieldset>

          {/* 03 — Features */}
          <fieldset className="es-step">
            <legend className="es-h">
              <span className="es-n">03</span>
              <span className="es-t">Which features?</span>
              {running(2)}
            </legend>
            {notice && notice.lines.length > 0 && (
              <p className="es-notice" key={notice.id} role="status">
                <b>Updated for {notice.type}.</b> {notice.lines.join(' ')}
              </p>
            )}
            <div className="es-chips es-feats">
              {est.features.filter((f) => offers(r.type, f)).map((f) => {
                const locked = lockedIn(f);
                const on = locked || picked.has(f.id);
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    aria-disabled={locked || undefined}
                    title={f.note || undefined}
                    className={`es-chip${on ? ' is-on' : ''}${locked ? ' is-locked' : ''}`}
                    onClick={(e) => !locked && flip(setPicked, f.id, e.currentTarget)}
                  >
                    <Mark on={on} />
                    {f.name}
                    {locked && <small>Included</small>}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 04 — Extras */}
          {items.length > 0 && (
            <fieldset className="es-step">
              <legend className="es-h">
                <span className="es-n">04</span>
                <span className="es-t">Anything extra?</span>
                {running(3)}
              </legend>
              <div className="es-chips">
                {items.map((a) => {
                  const on = extraIds.has(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      className={`es-chip${on ? ' is-on' : ''}`}
                      onClick={(e) => flip(setExtraIds, a.id, e.currentTarget)}
                    >
                      <Mark on={on} />
                      {a.name}
                      {a.note && <span className="es-chip-note">{a.note}</span>}
                      {r.isFree(a) && <small>Free</small>}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}
        </div>

        {/* The estimate */}
        <aside className="es-sum" aria-live="polite">
          <p className="es-label">Estimated starting price</p>
          <p className="es-total">
            <strong ref={(el) => (totalEls.current[0] = el)}>{rupees(r.total)}</strong>
          </p>
          <p className="es-based">
            Based on {r.plan ? <>our <b>{r.plan.name}</b> plan</> : 'your choices'}
            {r.plan?.delivery ? `, usually live in ${r.plan.delivery}` : ''}.
          </p>

          <dl className="es-pick">
            <div>
              <dt>Website</dt>
              <dd>{r.type.name}, {pages} {pages === 1 ? 'page' : 'pages'}</dd>
            </div>
            {featNames.length > 0 && (
              <div>
                <dt>Features</dt>
                <dd>{featNames.join(', ')}</dd>
              </div>
            )}
            {extras.length > 0 && (
              <div>
                <dt>Extras</dt>
                <dd>{extras.map((a) => a.name).join(', ')}</dd>
              </div>
            )}
          </dl>
          <p className="es-note" role="note">
            <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
              <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
              <path d="M8 7.2v4M8 4.8v.1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <span>
              <b>Estimate, not a quotation.</b> {est.note}
            </span>
          </p>

          {waHref && (
            <a className="es-send" href={waHref} target="_blank" rel="noopener noreferrer" onClick={() => send('whatsapp')}>
              <span className="es-send-ico" aria-hidden="true"><WaIcon /></span>
              Send on WhatsApp
            </a>
          )}
          {mailHref && (
            <a className="es-mail" href={mailHref} onClick={() => send('email')}>
              or send it by email
            </a>
          )}
        </aside>
      </div>
    </section>
  );
}
