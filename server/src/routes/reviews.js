import { Router } from 'express';
import crypto from 'node:crypto';
import Review from '../models/Review.js';
import { isConnected } from '../db.js';
import { requireAdmin } from '../auth.js';

// Reviews anyone can write: name, stars, a few words and (optionally) their
// business. They go live straight away; the owner hides or deletes them from
// the admin desk.
const router = Router();
const memory = []; // used when MongoDB isn't configured (lost on restart)

const PER_DAY = 3; // reviews one connection can post in 24 hours
const MIN_FILL_MS = 4000; // faster than this is a bot, not a person

const publicView = (r) => ({
  id: String(r._id ?? r.id),
  name: r.name,
  rating: r.rating,
  text: r.text,
  business: r.business,
  date: r.createdAt,
});

const adminView = (r) => ({ ...publicView(r), status: r.status });

const hashIp = (ip) => crypto.createHash('sha256').update(`sitecaliber:${ip || ''}`).digest('hex').slice(0, 32);
const clean = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max + 1);
const LINK = /(https?:\/\/|www\.|\.(com|net|xyz|ru|top|io)\b)/i;

async function findAll(filter = {}) {
  if (isConnected()) return Review.find(filter).sort({ createdAt: -1 }).limit(500).lean();
  return memory.filter((r) => !filter.status || r.status === filter.status).sort((a, b) => b.createdAt - a.createdAt);
}

// For the desk overview: every review, newest first, with status.
export const allReviews = async () => (await findAll()).map(adminView);

router.get('/', async (_req, res) => {
  try {
    const list = await findAll({ status: 'approved' });
    const count = list.length;
    const average = count ? Math.round((list.reduce((t, r) => t + r.rating, 0) / count) * 10) / 10 : 0;
    res.set('Cache-Control', 'no-store');
    res.json({ count, average, reviews: list.map(publicView) });
  } catch (err) {
    console.error('[reviews]', err);
    res.status(500).json({ error: 'Could not load reviews.' });
  }
});

router.post('/', async (req, res) => {
  const b = req.body || {};
  const name = clean(b.name, 60);
  const business = clean(b.business, 80);
  const text = String(b.text ?? '').trim();
  const rating = Number(b.rating);

  // Spam traps: a hidden field people never see, and a form filled too fast.
  // Bots get a normal-looking reply so they don't learn anything.
  const elapsed = Number(b.elapsed);
  if (b.website || !Number.isFinite(elapsed) || elapsed < MIN_FILL_MS) {
    return res.status(201).json({ ok: true, review: null });
  }

  if (name.length < 2) return res.status(400).json({ error: 'Please add your name.' });
  if (name.length > 60) return res.status(400).json({ error: 'Name is too long.' });
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ error: 'Please choose a star rating.' });
  if (text.length < 10) return res.status(400).json({ error: 'Please write a few words (at least 10 characters).' });
  if (text.length > 600) return res.status(400).json({ error: 'Please keep it under 600 characters.' });
  if (business.length > 80) return res.status(400).json({ error: 'Business name is too long.' });
  if (LINK.test(text) || LINK.test(name)) return res.status(400).json({ error: 'Please leave out links.' });

  const ipHash = hashIp(req.ip);
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

  try {
    const recent = isConnected()
      ? await Review.countDocuments({ ipHash, createdAt: { $gte: since } })
      : memory.filter((r) => r.ipHash === ipHash && r.createdAt >= since).length;
    if (recent >= PER_DAY) return res.status(429).json({ error: 'Thanks! You have already posted today. Please try again tomorrow.' });

    const doc = { name, rating, text, business, status: 'approved', ipHash };
    let saved;
    if (isConnected()) {
      saved = (await Review.create(doc)).toObject();
    } else {
      const now = new Date();
      saved = { id: crypto.randomUUID(), ...doc, createdAt: now, updatedAt: now };
      memory.push(saved);
    }
    res.status(201).json({ ok: true, review: publicView(saved) });
  } catch (err) {
    console.error('[reviews]', err);
    res.status(500).json({ error: 'Could not save right now. Please try again shortly.' });
  }
});

// ---- Admin desk (needs a signed-in session; see auth.js) ----
router.get('/all', requireAdmin, async (_req, res) => {
  try {
    res.json({ reviews: (await findAll()).map(adminView) });
  } catch (err) {
    console.error('[reviews]', err);
    res.status(500).json({ error: 'Could not load reviews.' });
  }
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const status = String(req.body?.status ?? '');
  if (!['approved', 'hidden'].includes(status)) return res.status(400).json({ error: 'Bad status.' });
  if (isConnected()) {
    const r = await Review.findByIdAndUpdate(req.params.id, { status }, { new: true }).lean().catch(() => null);
    return r ? res.json({ ok: true, review: adminView(r) }) : res.status(404).json({ error: 'Review not found.' });
  }
  const r = memory.find((x) => x.id === req.params.id);
  if (!r) return res.status(404).json({ error: 'Review not found.' });
  r.status = status;
  res.json({ ok: true, review: adminView(r) });
});

router.delete('/:id', requireAdmin, async (req, res) => {
  if (isConnected()) {
    const r = await Review.findByIdAndDelete(req.params.id).lean().catch(() => null);
    return r ? res.json({ ok: true }) : res.status(404).json({ error: 'Review not found.' });
  }
  const i = memory.findIndex((x) => x.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'Review not found.' });
  memory.splice(i, 1);
  res.json({ ok: true });
});

export default router;
