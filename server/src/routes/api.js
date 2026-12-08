import { Router } from 'express';
import { dbState } from '../db.js';
import { content } from '../content.js';
import reviews from './reviews.js';
import enquiries from './enquiries.js';
import track from './track.js';
import desk from './desk.js';
import work from './work.js';
import media from './media.js';
import { adminRouter } from '../auth.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ ok: true, db: dbState() });
});

router.get('/content', (_req, res) => res.json(content));
router.use('/reviews', reviews);
router.use('/enquiries', enquiries);
router.use('/track', track);
router.use('/admin', adminRouter);
router.use('/desk', desk);
router.use('/work', work);
router.use('/media', media);

export default router;
