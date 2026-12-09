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

// Last project list seen in this browser (public data only). Storage can be
// blocked (private mode), so every read and write is allowed to fail.
const WORK_KEY = 'sc-work-v1';
const readWorkCache = () => {
  try {
    const w = JSON.parse(localStorage.getItem(WORK_KEY));
    return w && Array.isArray(w.websites) && Array.isArray(w.designs) ? w : null;
  } catch {
    return null;
  }
};
const saveWorkCache = (w) => {
  try {
    localStorage.setItem(WORK_KEY, JSON.stringify(w));
  } catch {
    /* storage full or blocked: the next visit just loads it fresh */
  }
};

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
  // The last list this browser saw is shown straight away on the next visit, so
  // the wall and design gallery don't pop in (and push the page down) after
  // load; the fresh list replaces it a moment later.
  const [work, setWork] = useState(readWorkCache);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch('/api/work', { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const next = { websites: data?.websites || [], designs: data?.designs || [] };
        if (data) saveWorkCache(next);
        setWork(next);
      })
      .catch((e) => e.name !== 'AbortError' && setWork((w) => w || { websites: [], designs: [] }));
    return () => ctrl.abort();
  }, []);

  const wall = !work
    ? []
    : work.websites.length
    ? work.websites.map((w) => ({ title: w.title, category: w.category, url: w.url, phone: w.phone, ratio: w.ratio, solo: w.solo, focus: w.focus, image: w.images[0]?.src || `/api/media/${w.images[0]?.id}` }))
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

      {/* Rendered before the list arrives too, so its space is held and the
          sections below don't jump when the projects fade in. */}
      {(!work || wall.length > 0) && <Showcase items={wall} work={content.work} />}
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
