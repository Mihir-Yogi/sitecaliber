// Google Tag Manager / Google Analytics 4. Loads only when an ID is set in
// VITE_GA_ID (client/.env.production), so local builds and tests send nothing.
//   GTM-…  Google Tag Manager container (GA4 is set up inside Tag Manager)
//   G-…    Google Analytics 4 directly
// The desk never loads it, and track.js skips it for visitors who asked not to
// be tracked and for the owner's own devices ("Don't count me" on the desk).
const ID = (import.meta.env.VITE_GA_ID || '').trim();
const GTM = /^GTM-[A-Z0-9]{4,}$/.test(ID);
const GA = /^G-[A-Z0-9]{4,}$/.test(ID);
let ready = false;

const addScript = (src) => {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
};

export function loadGA() {
  if (ready || !(GTM || GA)) return;
  ready = true;
  window.dataLayer = window.dataLayer || [];
  if (GTM) {
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    addScript(`https://www.googletagmanager.com/gtm.js?id=${ID}`);
    return;
  }
  window.gtag = function gtag() {
    window.dataLayer.push(arguments); // gtag expects the arguments object itself
  };
  window.gtag('js', new Date());
  window.gtag('config', ID);
  addScript(`https://www.googletagmanager.com/gtag/js?id=${ID}`);
}

// With Tag Manager, events arrive as custom events of the same name
// ("contact", "generate_lead") for a GA4 event tag to forward.
export const gaEvent = (name, params = {}) => {
  if (!ready) return;
  if (GTM) window.dataLayer.push({ event: name, ...params });
  else window.gtag('event', name, params);
};
