import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { api, send } from './api.js';
import { Empty, reduced, settle, useRise } from './ui.jsx';
import { discardImage, mediaUrl, prepareImage, uploadImage } from './images.js';
import Framer from './Framer.jsx';
import { DEFAULT_FOCUS } from '../showcase/frame.js';

const KINDS = {
  website: {
    label: 'Websites',
    one: 'website',
    hint: 'Sites you built. They replace the sample screens on the moving wall in “Selected work”.',
    where: 'Shows on the moving wall of websites near the top of your homepage, with its link.',
    categories: ['Restaurant', 'Café', 'Clinic', 'Salon', 'Gym', 'Shop', 'Real estate', 'Coaching', 'Hotel', 'Portfolio'],
  },
  design: {
    label: 'Designs',
    one: 'design',
    hint: 'Instagram posts, cards, logos, posters… They show in the design gallery on the homepage.',
    where: 'Shows in the design gallery further down your homepage. No link needed.',
    categories: ['Instagram post', 'Instagram story', 'Business card', 'Logo', 'Poster', 'Flyer', 'Menu card', 'Banner', 'Wedding card'],
  },
};

const host = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

// The owner's portfolio: add real websites and designs, with images and links.
// Whatever is saved here shows on the website straight away.
export default function WorkPage({ onAuthLost }) {
  const [list, setList] = useState(null);
  const [kind, setKind] = useState('website');
  const [editing, setEditing] = useState(null); // null | { new: true, kind } | work item
  const [error, setError] = useState('');
  const root = useRef(null);
  useRise(root, [!!list]);

  const fail = (e) => (e.status === 401 ? onAuthLost() : setError(e.message));

  const load = () =>
    api('/work/all')
      .then((o) => setList(o.work))
      .catch(fail);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const move = async (id, dir) => {
    setError('');
    // Move it on screen first, then tell the server.
    setList((l) => {
      const same = l.filter((w) => w.kind === kind);
      const i = same.findIndex((w) => w.id === id);
      const j = dir === 'up' ? i - 1 : i + 1;
      if (j < 0 || j >= same.length) return l;
      [same[i], same[j]] = [same[j], same[i]];
      return [...same, ...l.filter((w) => w.kind !== kind)];
    });
    try {
      await send(`/work/${id}/move`, 'POST', { dir });
    } catch (e) {
      fail(e);
      load();
    }
  };

  const onSaved = (w, wasNew) => {
    setList((l) => (wasNew ? [w, ...l] : l.map((x) => (x.id === w.id ? w : x))));
    setKind(w.kind);
    setEditing(null);
  };

  const onDeleted = (id) => {
    setList((l) => l.filter((w) => w.id !== id));
    setEditing(null);
  };

  if (!list) return error ? <p className="dk-err" role="alert">{error}</p> : <div className="dk-loading" aria-busy="true" />;

  const shown = list.filter((w) => w.kind === kind);
  const k = KINDS[kind];

  return (
    <div ref={root}>
      <header className="dk-head" data-rise>
        <p className="dk-tag">Work</p>
        <h1>
          Your <em>work</em>
        </h1>
        <p className="dk-sub">Add websites you built and designs you made. They show on your website the moment you save.</p>
      </header>

      <div className="dk-bar-row" data-rise>
        <div className="dk-tabs" role="tablist" aria-label="Kind of work">
          {Object.entries(KINDS).map(([id, v]) => (
            <button key={id} type="button" role="tab" aria-selected={kind === id} className="dk-tab" onClick={() => setKind(id)}>
              {v.label} <span>{list.filter((w) => w.kind === id).length}</span>
            </button>
          ))}
        </div>
        <button type="button" className="dk-btn dk-add" onClick={() => setEditing({ isNew: true, kind })}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          Add {k.one}
        </button>
      </div>

      <p className="dk-muted dk-hint" data-rise>
        {k.hint}
      </p>

      {error && <p className="dk-err" role="alert">{error}</p>}

      {shown.length ? (
        <ul className="dk-wlist" data-rise>
          {shown.map((w, i) => (
            <li key={w.id} className={`dk-wrow${w.published ? '' : ' is-hidden'}`}>
              <button type="button" className="dk-wthumb" onClick={() => setEditing(w)} aria-label={`Edit ${w.title}`}>
                <img src={mediaUrl(w.images[0])} alt="" loading="lazy" />
                {w.images.length > 1 && <span className="dk-wcount">{w.images.length}</span>}
              </button>
              <div className="dk-wmain">
                <b>{w.title}</b>
                <span className="dk-muted dk-small0">
                  {[w.category, w.kind === 'website' ? (w.phone ? 'phone screenshot' : 'computer screenshot') : null].filter(Boolean).join(' · ')}
                </span>
                {w.url && (
                  <a className="dk-wlink" href={w.url} target="_blank" rel="noopener noreferrer">
                    {host(w.url)} ↗
                  </a>
                )}
                {!w.published && <span className="dk-pill is-off">Hidden from website</span>}
              </div>
              <div className="dk-wacts">
                <button type="button" className="dk-icon" onClick={() => move(w.id, 'up')} disabled={i === 0} aria-label={`Move ${w.title} up`}>
                  <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
                    <path d="M4 10l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button type="button" className="dk-icon" onClick={() => move(w.id, 'down')} disabled={i === shown.length - 1} aria-label={`Move ${w.title} down`}>
                  <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
                    <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button type="button" className="dk-act" onClick={() => setEditing(w)}>
                  Edit
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title={`No ${k.label.toLowerCase()} yet.`}>
          {kind === 'website'
            ? 'Until you add one, the website shows sample designs marked “Concept”.'
            : 'The design gallery stays hidden on the website until you add your first design.'}
        </Empty>
      )}

      {editing && (
        <Editor
          key={editing.id || 'new'}
          item={editing.isNew ? null : editing}
          startKind={editing.kind}
          others={list.filter((w) => w.kind === 'website' && w.published && w.id !== editing.id)}
          onClose={() => setEditing(null)}
          onSaved={onSaved}
          onDeleted={onDeleted}
          onAuthLost={onAuthLost}
        />
      )}
    </div>
  );
}

function Editor({ item, startKind, others, onClose, onSaved, onDeleted, onAuthLost }) {
  const isNew = !item;
  const [kind, setKind] = useState(item?.kind || startKind);
  const [title, setTitle] = useState(item?.title || '');
  const [category, setCategory] = useState(item?.category || '');
  const [url, setUrl] = useState(item?.url || '');
  const [phone, setPhone] = useState(!!item?.phone);
  const [ratio, setRatio] = useState(item?.ratio || 0); // block shape on the wall (0 = Auto)
  const [solo, setSolo] = useState(!!item?.solo); // a whole column to itself
  const [focus, setFocus] = useState(item?.focus || DEFAULT_FOCUS); // which part of the screenshot shows
  const [published, setPublished] = useState(item ? item.published : true);
  const [images, setImages] = useState(item?.images || []); // { id, src, width, height }
  const fresh = useRef([]); // ids uploaded in this editor, not saved yet
  const [busy, setBusy] = useState(''); // what's happening right now, in words
  const [error, setError] = useState('');
  const [asking, setAsking] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const sheet = useRef(null);
  const backdrop = useRef(null);
  const picker = useRef(null);
  const k = KINDS[kind];
  const many = kind === 'design';

  useLayoutEffect(() => {
    document.body.classList.add('dk-locked');
    let stop = () => {};
    if (!reduced()) {
      stop = settle(
        gsap.fromTo(backdrop.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }),
        gsap.fromTo(sheet.current, { x: 40, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.5, ease: 'expo.out', clearProps: 'transform' })
      );
    }
    return () => {
      stop();
      document.body.classList.remove('dk-locked');
    };
  }, []);

  // Uploads that end up unused (removed, replaced, or the editor closed without
  // saving) are thrown away so they don't fill the free storage.
  const dropUnused = (kept = []) => {
    fresh.current.filter((id) => !kept.some((im) => im.id === id)).forEach(discardImage);
    fresh.current = [];
  };
  const close = () => {
    dropUnused();
    onClose();
  };

  // Escape closes, unless something is uploading.
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !busy && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const fail = (e) => (e.status === 401 ? onAuthLost() : setError(e.message));

  const addFiles = async (files) => {
    const list = [...files];
    if (!list.length) return;
    setError('');
    const room = many ? 12 - images.length : 1;
    if (room <= 0) return setError('That’s the most images one design can have (12).');
    const todo = many ? list.slice(0, room) : list.slice(0, 1);
    try {
      for (let i = 0; i < todo.length; i++) {
        setBusy(todo.length > 1 ? `Uploading ${i + 1} of ${todo.length}…` : 'Uploading…');
        const ready = await prepareImage(todo[i], kind);
        const up = await uploadImage(ready);
        fresh.current.push(up.id);
        setImages((cur) => (many ? [...cur, up] : [up]));
        if (!many) setFocus({ ...DEFAULT_FOCUS }); // a new screenshot starts at its top
      }
    } catch (e) {
      fail(e);
    } finally {
      setBusy('');
      if (picker.current) picker.current.value = '';
    }
  };

  const shift = (i, d) =>
    setImages((cur) => {
      const j = i + d;
      if (j < 0 || j >= cur.length) return cur;
      const next = [...cur];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const save = async (e) => {
    e.preventDefault();
    setError('');
    if (!images.length) return setError(many ? 'Add at least one image.' : 'Add a screenshot of the website.');
    if (!title.trim()) return setError('Give it a name.');
    setBusy('Saving…');
    const body = { kind, title, category, url: kind === 'website' ? url : '', phone: kind === 'website' && phone, ratio, solo, focus, published, images };
    try {
      const out = isNew ? await send('/work', 'POST', body) : await send(`/work/${item.id}`, 'PATCH', body);
      dropUnused(images);
      onSaved(out.work, isNew);
    } catch (err) {
      fail(err);
      setBusy('');
    }
  };

  const remove = async () => {
    setBusy('Deleting…');
    try {
      await send(`/work/${item.id}`, 'DELETE');
      dropUnused();
      onDeleted(item.id);
    } catch (err) {
      fail(err);
      setBusy('');
    }
  };

  return (
    <div className="dk-modal" role="dialog" aria-modal="true" aria-labelledby="dk-ed-title">
      <div className="dk-backdrop" ref={backdrop} onClick={() => !busy && close()} />
      <form className="dk-sheet" ref={sheet} onSubmit={save} noValidate>
        <div className="dk-sheet-top">
          <h2 id="dk-ed-title">{isNew ? `Add a ${k.one}` : `Edit ${k.one}`}</h2>
          <button type="button" className="dk-icon" onClick={close} disabled={!!busy} aria-label="Close">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="dk-sheet-body">
          <div className="dk-field">
              <span className="dk-label">What is it?</span>
              <div className="dk-seg" role="radiogroup" aria-label="Kind of work">
                {Object.keys(KINDS).map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={kind === id}
                    className="dk-seg-b"
                    onClick={() => {
                      // A website uses one screenshot: keep the cover when switching.
                      setKind(id);
                      if (id === 'website') setImages((cur) => cur.slice(0, 1));
                    }}
                  >
                    {id === 'website' ? 'Website' : 'Design'}
                  </button>
                ))}
              </div>
              <p className="dk-muted dk-where">{k.where}</p>
            </div>

          <div className="dk-field">
            <span className="dk-label">{many ? 'Images' : 'Screenshot'}</span>
            {images.length > 0 && (
              <ul className={`dk-thumbs${many ? '' : ' is-one'}`}>
                {images.map((im, i) => (
                  <li key={im.id}>
                    <img src={mediaUrl(im)} alt="" />
                    <div className="dk-thumb-acts">
                      {many && images.length > 1 && (
                        <>
                          <button type="button" onClick={() => shift(i, -1)} disabled={i === 0} aria-label="Move image earlier">
                            ‹
                          </button>
                          <button type="button" onClick={() => shift(i, 1)} disabled={i === images.length - 1} aria-label="Move image later">
                            ›
                          </button>
                        </>
                      )}
                      <button type="button" onClick={() => setImages((cur) => cur.filter((x) => x.id !== im.id))} aria-label="Remove image">
                        ✕
                      </button>
                    </div>
                    {many && i === 0 && images.length > 1 && <span className="dk-cover">Cover</span>}
                  </li>
                ))}
              </ul>
            )}
            {(many || !images.length) && (
              <label
                className={`dk-drop${dragOver ? ' is-over' : ''}${busy ? ' is-busy' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  if (!busy) addFiles(e.dataTransfer.files);
                }}
              >
                <input ref={picker} type="file" accept="image/*" multiple={many} disabled={!!busy} onChange={(e) => addFiles(e.target.files)} />
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <path d="M12 16V5M7.5 9.5L12 5l4.5 4.5M5 19h14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <b>{busy && busy !== 'Saving…' && busy !== 'Deleting…' ? busy : many ? 'Choose images' : 'Choose a screenshot'}</b>
                <small>
                  {many
                    ? 'Up to 12. The first one is the cover. Drop them here or tap to pick.'
                    : 'A full-page screenshot works best. Drop it here or tap to pick.'}
                </small>
              </label>
            )}
            {!many && images.length > 0 && (
              <button type="button" className="dk-linkbtn" onClick={() => setImages([])} disabled={!!busy}>
                Replace screenshot
              </button>
            )}
          </div>

          {kind === 'website' && (
            <div className="dk-field">
              <span className="dk-label">Screenshot taken on</span>
              <div className="dk-seg" role="radiogroup" aria-label="Screenshot taken on">
                {[
                  [false, 'Computer'],
                  [true, 'Phone'],
                ].map(([v, label]) => (
                  <button key={label} type="button" role="radio" aria-checked={phone === v} className="dk-seg-b" onClick={() => setPhone(v)}>
                    {label}
                  </button>
                ))}
              </div>
              <small className="dk-muted">
                {phone
                  ? 'Best: a normal phone screenshot, for example 1170 × 2532 px. A full-page one works too.'
                  : 'Best: 1440 × 1100 px (the top of the page), or a full-page screenshot and pick the part below.'}
              </small>
            </div>
          )}

          {kind === 'website' && images.length > 0 && (
            <Framer
              src={mediaUrl(images[0])}
              phone={phone}
              ratio={ratio}
              solo={solo}
              focus={focus}
              wall={others.map((w) => ({ id: w.id, title: w.title, phone: w.phone, ratio: w.ratio, solo: w.solo, focus: w.focus, src: mediaUrl(w.images[0]) }))}
              onRatio={setRatio}
              onSolo={setSolo}
              onFocus={setFocus}
            />
          )}

          <label className="dk-field">
            <span className="dk-label">Name</span>
            <input className="dk-input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder={kind === 'website' ? 'Sweet Crumbs Bakery' : 'Diwali offer post'} />
          </label>

          <label className="dk-field">
            <span className="dk-label">Type</span>
            <input className="dk-input" value={category} onChange={(e) => setCategory(e.target.value)} maxLength={40} list={`dk-cats-${kind}`} placeholder={k.categories[0]} />
            <datalist id={`dk-cats-${kind}`}>
              {k.categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </label>

          {kind === 'website' && (
            <label className="dk-field">
              <span className="dk-label">Link</span>
              <input className="dk-input" value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" autoCapitalize="off" autoCorrect="off" placeholder="https://clientsite.com" />
              <small className="dk-muted">Visitors can open the live site from the wall. Leave empty if it isn’t live.</small>
            </label>
          )}

          <div className="dk-field dk-row-between">
            <div>
              <span className="dk-label">Show on website</span>
              <small className="dk-muted">{published ? 'Visible to visitors.' : 'Saved here, hidden from visitors.'}</small>
            </div>
            <button type="button" role="switch" aria-checked={published} aria-label="Show on website" className="dk-switch is-bare" onClick={() => setPublished((v) => !v)}>
              <span aria-hidden="true" />
            </button>
          </div>

          {error && (
            <p className="dk-err" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="dk-sheet-foot">
          {!isNew &&
            (asking ? (
              <span className="dk-acts">
                <button key="no" type="button" className="dk-act" onClick={() => setAsking(false)} disabled={!!busy}>
                  Keep
                </button>
                <button key="yes" type="button" className="dk-act is-danger" onClick={remove} disabled={!!busy}>
                  Yes, delete
                </button>
              </span>
            ) : (
              <button key="del" type="button" className="dk-act is-quiet" onClick={() => setAsking(true)} disabled={!!busy}>
                Delete
              </button>
            ))}
          <button type="submit" className="dk-btn" disabled={!!busy}>
            {busy === 'Saving…' ? 'Saving…' : isNew ? 'Add to website' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
