import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';
import Review from '../models/Review.js';
import { isConnected } from '../db.js';

// Reviews written by people signed in with Google. The browser sends the
// Google ID token; it is verified here, so every review belongs to a real
// Google account and nobody can post as someone else.
//
// Env:
//   GOOGLE_CLIENT_ID          OAuth web client id (also sent to the browser)
//   REVIEWS_REQUIRE_APPROVAL  "true" = new reviews wait until approved
//   REVIEWS_ADMIN_KEY         secret for approving / hiding reviews
const router = Router();
const memory = []; // used when MongoDB isn't configured (lost on restart)

const clientId = () => process.env.GOOGLE_CLIENT_ID || '';
let oauth;
const verifier = () => (oauth ??= new OAuth2Client(clientId()));

const publicView = (r) => ({
  id: String(r._id ?? r.id),
  name: r.name,
  picture: r.picture,
  rating: r.rating,
  text: r.text,
  business: r.business,
  date: r.updatedAt ?? r.createdAt,
});

async function findAll(filter = {}) {
  if (isConnected()) return Review.find(filter).sort({ updatedAt: -1 }).limit(200).lean();
  return memory.filter((r) => !filter.status || r.status === filter.status).sort((a, b) => b.updatedAt - a.updatedAt);
}

router.get('/', async (_req, res) => {
  try {
    const list = await findAll({ status: 'approved' });
    const count = list.length;
    const average = count ? Math.round((list.reduce((t, r) => t + r.rating, 0) / count) * 10) / 10 : 0;
    res.json({ clientId: clientId(), count, average, reviews: list.map(publicView) });
  } catch (err) {
    console.error('[reviews]', err);
    res.status(500).json({ error: 'Could not load reviews.' });
  }
});

router.post('/', async (req, res) => {
  if (!clientId()) return res.status(503).json({ error: 'Reviews are not open yet.' });

  const credential = String(req.body?.credential ?? '');
  const rating = Number(req.body?.rating);
  const text = String(req.body?.text ?? '').trim();
  const business = String(req.body?.business ?? '').trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ error: 'Please choose a star rating.' });
  if (text.length < 10) return res.status(400).json({ error: 'Please write a few words (at least 10 characters).' });
  if (text.length > 600) return res.status(400).json({ error: 'Please keep it under 600 characters.' });
  if (business.length > 80) return res.status(400).json({ error: 'Business name is too long.' });

  let who;
  try {
    const ticket = await verifier().verifyIdToken({ idToken: credential, audience: clientId() });
    who = ticket.getPayload();
  } catch {
    return res.status(401).json({ error: 'Your Google sign-in expired. Please sign in again.' });
  }
  if (!who?.sub || !who.email_verified) return res.status(401).json({ error: 'Please use a verified Google account.' });

  const status = process.env.REVIEWS_REQUIRE_APPROVAL === 'true' ? 'pending' : 'approved';
  const doc = {
    sub: who.sub,
    name: String(who.name || who.given_name || 'Google user').slice(0, 120),
    email: who.email,
    picture: String(who.picture || '').slice(0, 500),
    rating,
    text,
    business,
    status,
  };

  try {
    let saved;
    if (isConnected()) {
      // Writing again replaces your earlier review.
      saved = await Review.findOneAndUpdate({ sub: doc.sub }, doc, { new: true, upsert: true, setDefaultsOnInsert: true }).lean();
    } else {
      const now = new Date();
      const i = memory.findIndex((r) => r.sub === doc.sub);
      saved = { id: i >= 0 ? memory[i].id : String(Date.now()), createdAt: i >= 0 ? memory[i].createdAt : now, ...doc, updatedAt: now };
      if (i >= 0) memory[i] = saved;
      else memory.push(saved);
    }
    res.status(201).json({ ok: true, status, review: publicView(saved) });
  } catch (err) {
    console.error('[reviews]', err);
    res.status(500).json({ error: 'Could not save right now. Please try again shortly.' });
  }
});

// ---- Moderation (needs REVIEWS_ADMIN_KEY in the x-admin-key header) ----
const admin = (req, res, next) => {
  const key = process.env.REVIEWS_ADMIN_KEY;
  if (!key || req.get('x-admin-key') !== key) return res.status(404).end();
  next();
};

router.get('/all', admin, async (_req, res) => {
  const list = await findAll();
  res.json(list.map((r) => ({ ...publicView(r), email: r.email, status: r.status })));
});

router.patch('/:id', admin, async (req, res) => {
  const status = String(req.body?.status ?? '');
  if (!['approved', 'pending', 'hidden'].includes(status)) return res.status(400).json({ error: 'Bad status.' });
  if (isConnected()) {
    const r = await Review.findByIdAndUpdate(req.params.id, { status }, { new: true }).lean().catch(() => null);
    return r ? res.json({ ok: true }) : res.status(404).end();
  }
  const r = memory.find((x) => x.id === req.params.id);
  if (!r) return res.status(404).end();
  r.status = status;
  res.json({ ok: true });
});

export default router;
