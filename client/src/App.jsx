import { useEffect, useState } from 'react';
import { defaultContent } from './content.js';
import Nav from './components/Nav.jsx';
import DotHands from './components/DotHands.jsx';
import ProjectModal from './components/ProjectModal.jsx';
import Showcase from './components/Showcase.jsx';

export default function App() {
  const [content, setContent] = useState(defaultContent);
  const [open, setOpen] = useState(false);
  const [touch, setTouch] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch('/api/content', { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => data && setContent({ ...defaultContent, ...data }))
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  return (
    <main>
      <section className="hero">
        <DotHands touch={touch} />
        <Nav brand={content.brand} links={content.nav} />

        <div className="copy">
          <h1>
            <span className="muted">{content.headline.muted}</span>
            {content.headline.strong}
            {content.headline.accent && <em> {content.headline.accent}</em>}
          </h1>
          <p>{content.subline}</p>
          <div
            className="cta"
            onPointerEnter={() => setTouch(true)}
            onPointerLeave={() => setTouch(false)}
            onFocus={() => setTouch(true)}
            onBlur={() => setTouch(false)}
          >
            <button type="button" className="cta-btn" aria-label={content.cta} onClick={() => setOpen(true)}>
              <span className="cta-label">
                <span>{content.cta}</span>
                <span aria-hidden="true">{content.cta}</span>
              </span>
              <span className="cta-icon" aria-hidden="true">
                <svg viewBox="0 0 16 16" width="12" height="12">
                  <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </button>
          </div>
        </div>
      </section>

      {content.showcase?.length > 0 && <Showcase items={content.showcase} work={content.work} />}

      {open && <ProjectModal onClose={() => setOpen(false)} />}
    </main>
  );
}
