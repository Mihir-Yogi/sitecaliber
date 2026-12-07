// Anonymous visit counting and enquiry saving for the owner's desk.
// No cookies and nothing personal: the server only adds up numbers.
// The owner can switch counting off for their own device on the desk.
// Google Analytics (ga.js) follows the same switch and Do Not Track.
import { gaEvent, loadGA } from './ga.js';

export const NOT_ME = 'sc-not-me';

export const off = () => {
  try {
    if (localStorage.getItem(NOT_ME) === '1') return true;
  } catch {
    /* storage blocked: count as normal */
  }
  return navigator.doNotTrack === '1' || window.doNotTrack === '1';
};

const post = (path, body) =>
  fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    keepalive: true, // still sends when the visitor is leaving for WhatsApp
  }).catch(() => {});

// One page view, plus taps on WhatsApp / email / call links anywhere on the page.
export function startTracking() {
  if (off()) return () => {};
  loadGA();
  post('/api/track', { t: 'view', ref: document.referrer || '' });

  const onClick = (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    const via = /wa\.me|whatsapp/i.test(href) ? 'whatsapp' : href.startsWith('mailto:') ? 'email' : href.startsWith('tel:') ? 'call' : null;
    if (!via) return;
    post('/api/track', { t: 'contact', via });
    gaEvent('contact', { method: via });
  };
  document.addEventListener('click', onClick, true);
  return () => document.removeEventListener('click', onClick, true);
}

// Saves a project brief or estimate when it is sent, so it shows on the desk.
// Enquiries are saved even when visit counting is off: they're real work.
export function saveEnquiry(enquiry) {
  post('/api/enquiries', enquiry);
  gaEvent('generate_lead', {
    form: enquiry.source, // brief or estimate
    method: enquiry.via, // whatsapp or email
    ...(enquiry.total ? { value: enquiry.total, currency: 'INR' } : {}),
  });
}
