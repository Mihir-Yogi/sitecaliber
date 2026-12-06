import { useEffect, useState } from 'react';
import { defaultContent } from './content.js';
import Nav from './components/Nav.jsx';
import DotHands from './components/DotHands.jsx';
import ContactMenu from './components/ContactMenu.jsx';
import Showcase from './components/Showcase.jsx';

export default function App() {
  const [content, setContent] = useState(defaultContent);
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
          <div className="cta">
            <ContactMenu label={content.cta} contact={content.contact} onTouch={setTouch} />
          </div>
        </div>
      </section>

      {content.showcase?.length > 0 && <Showcase items={content.showcase} work={content.work} />}

    </main>
  );
}
