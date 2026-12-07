import { Router } from 'express';
import { recordView, recordContact } from '../stats.js';

// Anonymous visit counting from the public site. No cookies; bots and
// link-preview crawlers are ignored.
const router = Router();
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|lighthouse|headless|phantom|curl|wget|python|axios|node-fetch|go-http/i;
const VIA = new Set(['whatsapp', 'email', 'call']);

// "https://www.google.com/search?q=…" -> "google.com"; own site -> null.
function refHost(ref, req) {
  try {
    const u = new URL(String(ref));
    if (!/^https?:$/.test(u.protocol)) return null;
    const host = u.hostname.replace(/^www\./, '').replace(/^m\./, '').toLowerCase().slice(0, 60);
    const own = String(req.get('host') || '').replace(/:\d+$/, '').replace(/^www\./, '');
    if (!host || host === own || host.endsWith('.vercel.app') || host === 'localhost') return null;
    if (/(^|\.)google\./.test(host)) return 'google';
    if (/(^|\.)(facebook|fb)\.com$|^l\.facebook\.com$/.test(host)) return 'facebook';
    if (/(^|\.)instagram\.com$/.test(host)) return 'instagram';
    if (/(^|\.)linkedin\.com$|^lnkd\.in$/.test(host)) return 'linkedin';
    if (/(^|\.)(bing|duckduckgo|yahoo)\.com$/.test(host)) return host.split('.').slice(-2, -1)[0];
    return host;
  } catch {
    return null;
  }
}

// Counting is best effort: the reply is always 204, and it is sent only after
// the count is written (serverless functions can stop once they've replied).
router.post('/', async (req, res) => {
  const ua = String(req.get('user-agent') || '');
  const b = req.body || {};
  if (ua && !BOT.test(ua) && req.get('dnt') !== '1') {
    try {
      if (b.t === 'view') {
        await recordView({ ip: req.ip, ua, ref: refHost(b.ref, req), mobile: /Mobi|Android|iPhone|iPad/i.test(ua) });
      } else if (b.t === 'contact' && VIA.has(b.via)) {
        await recordContact(b.via);
      }
    } catch (err) {
      console.error('[track]', err.message);
    }
  }
  res.status(204).end();
});

export default router;
