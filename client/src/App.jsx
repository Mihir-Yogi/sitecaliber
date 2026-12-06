import { useEffect, useState } from 'react';
import { defaultContent } from './content.js';
import Nav from './components/Nav.jsx';
import DotHands from './components/DotHands.jsx';
import ProjectModal from './components/ProjectModal.jsx';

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
    <section className="hero">
      <DotHands touch={touch} />
      <Nav brand={content.brand} links={content.nav} />

      <div className="copy">
        <h1>
          <span className="muted">{content.headline.muted}</span>
          {content.headline.strong}
        </h1>
        <p>{content.subline}</p>
        <div
          className="cta"
          onPointerEnter={() => setTouch(true)}
          onPointerLeave={() => setTouch(false)}
          onFocus={() => setTouch(true)}
          onBlur={() => setTouch(false)}
        >
          <button type="button" onClick={() => setOpen(true)}>
            {content.cta}
          </button>
        </div>
      </div>

      {open && <ProjectModal onClose={() => setOpen(false)} />}
    </section>
  );
}
