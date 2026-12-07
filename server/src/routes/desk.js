import { Router } from 'express';
import { requireAdmin } from '../auth.js';
import { readStats, dayKey } from '../stats.js';
import { listEnquiries } from './enquiries.js';
import { allReviews } from './reviews.js';

// Numbers for the desk: the overview page and the visitors page.
const router = Router();
router.use(requireAdmin);

const pct = (now, before) => (before ? Math.round(((now - before) / before) * 100) : null);

router.get('/overview', async (_req, res) => {
  try {
    const [stats14, enquiries, reviews] = await Promise.all([readStats(14), listEnquiries(), allReviews()]);
    const week = stats14.series.slice(-7);
    const prev = stats14.series.slice(0, 7);
    const sum = (rows, f) => rows.reduce((t, d) => t + d[f], 0);

    const month = dayKey().slice(0, 7); // this month, India time
    const thisMonth = enquiries.filter((e) => dayKey(new Date(e.date)).startsWith(month));
    const live = reviews.filter((r) => r.status !== 'hidden');

    res.json({
      week,
      visitors: { now: sum(week, 'visitors'), change: pct(sum(week, 'visitors'), sum(prev, 'visitors')) },
      contacts: { now: sum(week, 'contacts'), change: pct(sum(week, 'contacts'), sum(prev, 'contacts')) },
      enquiries: {
        fresh: enquiries.filter((e) => e.status === 'new').length,
        talking: enquiries.filter((e) => e.status === 'talking').length,
        month: thisMonth.length,
        wonMonth: thisMonth.filter((e) => e.status === 'won').reduce((t, e) => t + (e.value || e.total || 0), 0),
        latest: enquiries.slice(0, 5),
      },
      reviews: {
        count: live.length,
        average: live.length ? Math.round((live.reduce((t, r) => t + r.rating, 0) / live.length) * 10) / 10 : 0,
        latest: reviews.slice(0, 3),
      },
    });
  } catch (err) {
    console.error('[desk]', err);
    res.status(500).json({ error: 'Could not load the overview.' });
  }
});

router.get('/stats', async (req, res) => {
  const days = [7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
  try {
    res.json(await readStats(days));
  } catch (err) {
    console.error('[desk]', err);
    res.status(500).json({ error: 'Could not load visitor numbers.' });
  }
});

export default router;
