import { useEffect, useState } from 'react';
import { defaultContent } from './content.js';
import Nav from './components/Nav.jsx';
import DotHands from './components/DotHands.jsx';
import ContactMenu from './components/ContactMenu.jsx';
import Showcase from './components/Showcase.jsx';
import Founder from './components/Founder.jsx';
import Process from './components/Process.jsx';
import Services from './components/Services.jsx';
import Inquiry from './components/Inquiry.jsx';
import Reviews from './components/Reviews.jsx';
import Designs from './components/Designs.jsx';
import Footer from './components/Footer.jsx';
import { smoothAnchors, keepTriggersFresh } from './motion/scroll.js';
import { startTracking } from './track.js';

export default function App() {
  const [content, setContent] = useState(defaultContent);
  const [touch, setTouch] = useState(false);

  // GSAP glide for in-page links, and scroll reveals kept in step with the layout.
  useEffect(() => {
    const a = smoothAnchors();
    const b = keepTriggersFresh();
    const c = startTracking();
    return () => {
      a();
      b();
      c();
    };
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch('/api/content', { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => data && setContent({ ...defaultContent, ...data }))
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  // Real work added from the desk. Until a website is added, the wall keeps the sample concepts.
  // null until the list arrives, so the wall never flashes samples before real work.
  const [work, setWork] = useState(null);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch('/api/work', { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setWork({ websites: data?.websites || [], designs: data?.designs || [] }))
      .catch((e) => e.name !== 'AbortError' && setWork({ websites: [], designs: [] }));
    return () => ctrl.abort();
  }, []);

  const wall = !work
    ? []
    : work.websites.length
    ? work.websites.map((w) => ({ title: w.title, category: w.category, url: w.url, phone: w.phone, image: w.images[0]?.src || `/api/media/${w.images[0]?.id}` }))
    : content.showcase || [];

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

      {wall.length > 0 && <Showcase items={wall} work={content.work} />}
      {content.designs && work?.designs.length > 0 && <Designs data={content.designs} items={work.designs} />}
      {content.founder && <Founder data={content.founder} contact={content.contact} />}
      {content.process && <Process data={content.process} />}
      {content.services && <Services data={content.services} contact={content.contact} />}
      {content.reviews && <Reviews data={content.reviews} />}
      {content.inquiry && <Inquiry data={content.inquiry} contact={content.contact} plans={content.services?.plans || []} />}

      {content.footer && <Footer data={content.footer} brand={content.brand} contact={content.contact} />}
    </main>
  );
}
