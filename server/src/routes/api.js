import { Router } from 'express';
import Lead from '../models/Lead.js';
import { isConnected } from '../db.js';
import { content } from '../content.js';
import reviews from './reviews.js';
import { adminRouter } from '../auth.js';

const router = Router();
const memoryLeads = [];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.get('/health', (_req, res) => {
  res.json({ ok: true, db: isConnected() ? 'mongodb' : 'memory' });
});

router.get('/content', (_req, res) => res.json(content));
router.use('/reviews', reviews);
router.use('/admin', adminRouter);

router.post('/leads', async (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  const email = String(req.body?.email ?? '').trim();
  const message = String(req.body?.message ?? '').trim();

  if (!name || name.length > 120) return res.status(400).json({ error: 'Please enter your name.' });
  if (!EMAIL.test(email) || email.length > 200) return res.status(400).json({ error: 'Please enter a valid email.' });
  if (message.length > 2000) return res.status(400).json({ error: 'Message is too long.' });

  try {
    if (isConnected()) {
      const lead = await Lead.create({ name, email, message });
      return res.status(201).json({ ok: true, id: lead._id });
    }
    const lead = { id: String(memoryLeads.length + 1), name, email, message, createdAt: new Date() };
    memoryLeads.push(lead);
    return res.status(201).json({ ok: true, id: lead.id });
  } catch (err) {
    console.error('[leads]', err);
    return res.status(500).json({ error: 'Could not save right now. Try again shortly.' });
  }
});

export default router;
