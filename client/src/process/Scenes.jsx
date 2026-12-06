import './shared.css';

// Small pictures for the six steps of How it works, shared by both layouts.
// Classes a-up / a-pop / a-grow tell the animation how each piece arrives.

export const Tick = ({ s = 14 }) => (
  <svg viewBox="0 0 16 16" width={s} height={s} aria-hidden="true">
    <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// A small picture for each step, so the idea reads at a glance.
// Classes a-up / a-pop / a-grow tell the animation how each piece arrives.
export function Scene({ i }) {
  switch (i) {
    case 0:
      return (
        <div className="jr-s jr-s1">
          <div className="s-card a-up">
            <span className="s-cal" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <rect x="4" y="5.5" width="16" height="14" rx="3" /><path d="M4 10h16M9 3.5v4M15 3.5v4" />
              </svg>
            </span>
            <span className="s-txt"><b>One-on-one meeting</b><small>Date fixed</small></span>
            <span className="s-ok a-pop"><Tick s={12} /></span>
          </div>
          <div className="s-times">
            {['Morning', 'Afternoon', 'Evening'].map((t, k) => (
              <span key={t} className={`s-chip a-up${k === 1 ? ' is-on' : ''}`}>{t}</span>
            ))}
          </div>
          <p className="s-cap a-up">You pick the time</p>
        </div>
      );
    case 1:
      return (
        <div className="jr-s jr-s2">
          {[['What', 'we build', '88%'], ['Why', 'it helps you', '72%'], ['Cost', 'every rupee', '94%']].map(([a, b, w]) => (
            <div key={a} className="s-row a-up">
              <span className="s-lab"><b>{a}</b> {b}</span>
              <span className="s-bar"><i className="a-grow" style={{ width: w }} /></span>
              <span className="s-ok a-pop"><Tick s={12} /></span>
            </div>
          ))}
        </div>
      );
    case 2:
      return (
        <div className="jr-s jr-s3">
          <div className="s-doc a-up">
            <b>Project plan</b>
            <i className="a-grow" style={{ width: '90%' }} />
            <i className="a-grow" style={{ width: '72%' }} />
            <i className="a-grow" style={{ width: '82%' }} />
            <i className="a-grow" style={{ width: '56%' }} />
            <span className="s-stamp a-pop">Approved</span>
          </div>
        </div>
      );
    case 3:
      return (
        <div className="jr-s jr-s4">
          <div className="s-win a-up">
            <div className="s-bar3"><i /><i /><i /></div>
            <div className="s-page">
              <span className="s-nav a-grow" />
              <span className="s-hero a-up" />
              <div className="s-cols"><span className="a-up" /><span className="a-up" /><span className="a-up" /></div>
            </div>
          </div>
          <span className="s-badge a-pop">On time</span>
        </div>
      );
    case 4:
      return (
        <div className="jr-s jr-s5">
          <span className="s-live a-pop"><i />Live</span>
          {['Every page', 'Every feature', 'Every promised service'].map((t) => (
            <div key={t} className="s-line a-up">
              <span>{t}</span>
              <span className="s-ok a-pop"><Tick s={12} /></span>
            </div>
          ))}
        </div>
      );
    default:
      return (
        <div className="jr-s jr-s6">
          <span className="s-key a-pop" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <circle cx="8" cy="15.5" r="4" /><path d="M10.9 12.6L19.5 4M16.5 7l2.5 2.5M14.3 9.2l1.8 1.8" />
            </svg>
            Yours
          </span>
          <div className="s-chips">
            {['Domain', 'Hosting', 'Admin login', 'How-to videos', 'Source code', 'Backup'].map((t) => (
              <span key={t} className="s-chip a-pop">{t}</span>
            ))}
          </div>
        </div>
      );
  }
}
