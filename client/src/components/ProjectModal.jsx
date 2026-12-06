import { useEffect, useRef, useState } from 'react';

export default function ProjectModal({ onClose }) {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [state, setState] = useState({ status: 'idle', error: '' });
  const first = useRef(null);

  useEffect(() => {
    first.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setState({ status: 'sending', error: '' });
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Something went wrong.');
      setState({ status: 'done', error: '' });
    } catch (err) {
      setState({ status: 'idle', error: err.message || 'Could not reach the server.' });
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close">
          ×
        </button>
        {state.status === 'done' ? (
          <div className="modal-done">
            <h2 id="modal-title">Thank you.</h2>
            <p>We’ll read every word and reply within two working days.</p>
            <button className="pill" type="button" onClick={onClose}>
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <h2 id="modal-title">Start your project</h2>
            <p className="modal-sub">Tell us a little about what you want to build.</p>
            <label>
              Name
              <input ref={first} value={form.name} onChange={set('name')} required maxLength={120} />
            </label>
            <label>
              Email
              <input type="email" value={form.email} onChange={set('email')} required maxLength={200} />
            </label>
            <label>
              Project
              <textarea rows={4} value={form.message} onChange={set('message')} maxLength={2000} />
            </label>
            {state.error && <p className="modal-error">{state.error}</p>}
            <button className="pill" type="submit" disabled={state.status === 'sending'}>
              {state.status === 'sending' ? 'Sending…' : 'Send'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
