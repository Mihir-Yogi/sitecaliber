// Concept website screens for the showcase wall. They are fictional businesses,
// labelled "Concept" on the page, and are replaced by real project screenshots
// (an `image` on the project in content.js) as real work arrives.
// Every size is in em, so a screen scales with its panel.

const Nav = ({ logo, links = 3, cta, dark }) => (
  <div className={`mk-nav${dark ? ' dk' : ''}`}>
    <b>{logo}</b>
    <span className="mk-links">
      {Array.from({ length: links }, (_, i) => (
        <i key={i} />
      ))}
    </span>
    {cta && <em>{cta}</em>}
  </div>
);

function Ember() {
  return (
    <div className="mk mk-ember">
      <Nav logo="Ember & Oak" cta="Order" dark />
      <div className="mk-hero">
        <p className="mk-eyebrow">Wood-fired kitchen · Since 2014</p>
        <h4>Fire-cooked, every night.</h4>
        <div className="mk-row">
          <em className="mk-btn">Order for pickup</em>
          <em className="mk-btn ghost">See the menu</em>
        </div>
      </div>
      <div className="mk-photo ember-photo" />
      <div className="mk-menu">
        {[
          ['Smoked short rib', '24'],
          ['Charred leeks, miso', '12'],
          ['Flatbread, honey chili', '14'],
        ].map(([d, p]) => (
          <div key={d}>
            <span>{d}</span>
            <span>${p}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Clinic() {
  return (
    <div className="mk mk-phone mk-clinic">
      <Nav logo="Northside" links={0} cta="☰" />
      <p className="mk-eyebrow">Family clinic</p>
      <h4>Book a doctor in 60 seconds.</h4>
      <div className="mk-cal">
        {Array.from({ length: 21 }, (_, i) => (
          <i key={i} className={i === 9 ? 'on' : [2, 5, 13, 17].includes(i) ? 'off' : ''} />
        ))}
      </div>
      <div className="mk-slots">
        {['9:30', '10:15', '11:00', '2:45'].map((t, i) => (
          <em key={t} className={i === 1 ? 'on' : ''}>
            {t}
          </em>
        ))}
      </div>
      <em className="mk-btn block">Confirm booking</em>
    </div>
  );
}

function Loom() {
  return (
    <div className="mk mk-loom">
      <Nav logo="LOOM&THREAD" cta="Bag (2)" />
      <div className="mk-split">
        <div>
          <p className="mk-eyebrow">Autumn edit</p>
          <h4>Made slowly, worn often.</h4>
          <em className="mk-btn">Shop the edit</em>
        </div>
        <div className="mk-photo loom-photo" />
      </div>
      <div className="mk-grid4">
        {['#c9b8a0', '#8c6d55', '#d9d2c5', '#4d4a45'].map((c, i) => (
          <div key={c}>
            <span style={{ background: c }} />
            <small>{['Wool overshirt', 'Cord trouser', 'Linen tee', 'Field jacket'][i]}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

function Keystone() {
  return (
    <div className="mk mk-key">
      <Nav logo="Keystone Homes" cta="List a home" />
      <h4>Find the home that fits your life.</h4>
      <div className="mk-search">
        <span>City or area</span>
        <span>Any price</span>
        <em>Search</em>
      </div>
      <div className="mk-cards3">
        {['key-a', 'key-b', 'key-c'].map((c, i) => (
          <div key={c}>
            <span className={`mk-photo ${c}`} />
            <b>{['$420,000', '$615,000', '$389,000'][i]}</b>
            <small>{['3 bd · 2 ba · Elm St', '4 bd · 3 ba · Hillview', '2 bd · 2 ba · Riverside'][i]}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

function Aria() {
  return (
    <div className="mk mk-phone mk-aria">
      <Nav logo="Aria Mehta" links={0} cta="☰" />
      <span className="aria-face" />
      <h4>Lead with clarity, not burnout.</h4>
      <p className="mk-body">1:1 coaching for founders and first-time managers.</p>
      <em className="mk-btn block">Book a free call</em>
      <div className="mk-quote">“Three sessions in, my team noticed.”</div>
    </div>
  );
}

function Ledgerly() {
  return (
    <div className="mk mk-ledger">
      <div className="ledger-side">
        <b>Ledgerly</b>
        {['Overview', 'Orders', 'Leads', 'Reports'].map((l, i) => (
          <span key={l} className={i === 0 ? 'on' : ''}>
            {l}
          </span>
        ))}
      </div>
      <div className="ledger-main">
        <p className="mk-eyebrow">Today</p>
        <div className="ledger-kpis">
          {[
            ['Sales', '$8,240'],
            ['Orders', '126'],
            ['Leads', '38'],
          ].map(([k, v]) => (
            <div key={k}>
              <small>{k}</small>
              <b>{v}</b>
            </div>
          ))}
        </div>
        <div className="ledger-chart">
          {[40, 62, 48, 75, 58, 88, 70, 95, 82, 100].map((h, i) => (
            <i key={i} style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

function Pulse() {
  return (
    <div className="mk mk-phone mk-pulse">
      <Nav logo="PULSE" links={0} cta="Join" dark />
      <h4>TRAIN WITH PURPOSE.</h4>
      <div className="mk-photo pulse-photo" />
      <div className="pulse-stats">
        <div>
          <b>42</b>
          <small>classes / week</small>
        </div>
        <div>
          <b>7</b>
          <small>day free trial</small>
        </div>
      </div>
      <em className="mk-btn block">Start free trial</em>
    </div>
  );
}

function Ritual() {
  return (
    <div className="mk mk-ritual">
      <Nav logo="Morning Ritual" cta="Find us" />
      <div className="mk-split">
        <div className="mk-photo ritual-photo" />
        <div>
          <p className="mk-eyebrow">Coffee & bakery</p>
          <h4>Slow mornings, served daily.</h4>
          <p className="mk-body">Small-batch roasts and bread baked before sunrise.</p>
          <em className="mk-btn">Order ahead</em>
        </div>
      </div>
      <div className="ritual-hours">
        <span>Mon–Fri 7–4</span>
        <span>Sat–Sun 8–3</span>
        <span>12 Park Lane</span>
      </div>
    </div>
  );
}

function Glow() {
  return (
    <div className="mk mk-phone mk-glow">
      <Nav logo="glow." links={0} cta="☰" />
      <h4>Hair, skin & calm.</h4>
      <div className="mk-photo glow-photo" />
      {['Cut & finish · 45m', 'Colour refresh · 90m', 'Facial · 60m'].map((s) => (
        <div key={s} className="glow-row">
          <span>{s}</span>
          <em>Book</em>
        </div>
      ))}
    </div>
  );
}

function Fieldwork() {
  return (
    <div className="mk mk-field">
      <Nav logo="FIELDWORK" cta="Contact" />
      <h4>Architecture for the places people return to.</h4>
      <div className="field-grid">
        <span className="mk-photo field-a" />
        <span className="mk-photo field-b" />
        <span className="mk-photo field-c" />
      </div>
      <div className="field-meta">
        <span>Selected work</span>
        <span>2019 — 2026</span>
      </div>
    </div>
  );
}

export const MOCKS = {
  ember: { Comp: Ember, phone: false },
  clinic: { Comp: Clinic, phone: true },
  loom: { Comp: Loom, phone: false },
  keystone: { Comp: Keystone, phone: false },
  aria: { Comp: Aria, phone: true },
  ledgerly: { Comp: Ledgerly, phone: false },
  pulse: { Comp: Pulse, phone: true },
  ritual: { Comp: Ritual, phone: false },
  glow: { Comp: Glow, phone: true },
  fieldwork: { Comp: Fieldwork, phone: false },
};
