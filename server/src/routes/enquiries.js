import { Router } from 'express';
import crypto from 'node:crypto';
import Enquiry from '../models/Enquiry.js';
import { isConnected } from '../db.js';
import { requireAdmin } from '../auth.js';
import { hash, recordEnquiry } from '../stats.js';

// Project briefs and cost estimates sent from the website, and the desk's
// tools to follow them up.
const router = Router();
const memory = [];
const STATUSES = ['new', 'talking', 'won', 'lost'];
const PER_DAY = 15;

const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const view = (e) => ({
  id: String(e._id ?? e.id),
  source: e.source,
  via: e.via,
  name: e.name,
  business: e.business,
  details: (e.details || []).map((d) => ({ label: d.label, value: d.value })),
  plan: e.plan,
  total: e.total,
  status: e.status,
  value: e.value,
  notes: e.notes,
  date: e.createdAt,
  updated: e.updatedAt,
});

// ---- Public: saved when a visitor taps "Send on WhatsApp / by email". ----
router.post('/', async (req, res) => {
  const b = req.body || {};
  const source = b.source === 'estimate' ? 'estimate' : b.source === 'brief' ? 'brief' : null;
  if (!source) return res.status(400).json({ error: 'Unknown form.' });

  const details = (Array.isArray(b.details) ? b.details : [])
    .slice(0, 20)
    .map((d) => ({ label: text(d?.label, 40), value: text(d?.value, 600) }))
    .filter((d) => d.label && d.value);
  if (!details.length) return res.status(400).json({ error: 'Nothing to save.' });

  const doc = {
    source,
    via: b.via === 'email' ? 'email' : 'whatsapp',
    name: text(b.name, 80),
    business: text(b.business, 120),
    details,
    plan: text(b.plan, 60),
    total: Math.max(0, Math.min(10_000_000, Math.round(Number(b.total) || 0))),
    ipHash: hash(`enq|${req.ip}`),
  };
  // The same brief sent twice (e.g. WhatsApp, then email) is saved once.
  doc.fingerprint = hash(JSON.stringify([doc.ipHash, source, doc.name, details]));

  try {
    const since = new Date(Date.now() - 24 * 3600 * 1000);
    const recentSame = new Date(Date.now() - 6 * 3600 * 1000);
    if (isConnected()) {
      if (await Enquiry.exists({ fingerprint: doc.fingerprint, createdAt: { $gte: recentSame } })) return res.status(200).json({ ok: true });
      if ((await Enquiry.countDocuments({ ipHash: doc.ipHash, createdAt: { $gte: since } })) >= PER_DAY) return res.status(200).json({ ok: true });
      await Enquiry.create(doc);
    } else {
      if (memory.some((e) => e.fingerprint === doc.fingerprint && e.createdAt >= recentSame)) return res.status(200).json({ ok: true });
      if (memory.filter((e) => e.ipHash === doc.ipHash && e.createdAt >= since).length >= PER_DAY) return res.status(200).json({ ok: true });
      const now = new Date();
      memory.push({ id: crypto.randomUUID(), status: 'new', value: 0, notes: '', ...doc, createdAt: now, updatedAt: now });
    }
    await recordEnquiry().catch(() => {});
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error('[enquiries]', err);
    res.status(500).json({ error: 'Could not save.' });
  }
});

// ---- Desk ----
export async function listEnquiries(filter = {}) {
  if (isConnected()) return (await Enquiry.find(filter).sort({ createdAt: -1 }).limit(1000).lean()).map(view);
  return memory
    .filter((e) => !filter.status || e.status === filter.status)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(view);
}

router.get('/', requireAdmin, async (_req, res) => {
  try {
    res.json({ enquiries: await listEnquiries() });
  } catch (err) {
    console.error('[enquiries]', err);
    res.status(500).json({ error: 'Could not load enquiries.' });
  }
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const b = req.body || {};
  const set = {};
  if (b.status !== undefined) {
    if (!STATUSES.includes(b.status)) return res.status(400).json({ error: 'Unknown status.' });
    set.status = b.status;
  }
  if (b.value !== undefined) set.value = Math.max(0, Math.min(100_000_000, Math.round(Number(b.value) || 0)));
  if (b.notes !== undefined) set.notes = String(b.notes).slice(0, 4000);
  if (!Object.keys(set).length) return res.status(400).json({ error: 'Nothing to change.' });

  try {
    if (isConnected()) {
      const e = await Enquiry.findByIdAndUpdate(req.params.id, set, { new: true }).lean().catch(() => null);
      return e ? res.json({ ok: true, enquiry: view(e) }) : res.status(404).json({ error: 'Enquiry not found.' });
    }
    const e = memory.find((x) => x.id === req.params.id);
    if (!e) return res.status(404).json({ error: 'Enquiry not found.' });
    Object.assign(e, set, { updatedAt: new Date() });
    res.json({ ok: true, enquiry: view(e) });
  } catch (err) {
    console.error('[enquiries]', err);
    res.status(500).json({ error: 'Could not save.' });
  }
});

router.delete('/:id', requireAdmin, async (req, res) => {
  if (isConnected()) {
    const e = await Enquiry.findByIdAndDelete(req.params.id).lean().catch(() => null);
    return e ? res.json({ ok: true }) : res.status(404).json({ error: 'Enquiry not found.' });
  }
  const i = memory.findIndex((x) => x.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'Enquiry not found.' });
  memory.splice(i, 1);
  res.json({ ok: true });
});

// A spreadsheet (CSV) of every enquiry, for Excel or Google Sheets.
router.get('/export.csv', requireAdmin, async (_req, res) => {
  const list = await listEnquiries();
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // stop spreadsheet formulas
    return `"${s.replace(/"/g, '""')}"`;
  };
  const head = ['Date', 'Status', 'Name', 'Business', 'Form', 'Sent by', 'Plan', 'Estimate (₹)', 'Deal value (₹)', 'Details', 'Notes'];
  const lines = list.map((e) =>
    [
      new Date(e.date).toISOString().slice(0, 10),
      e.status,
      e.name,
      e.business,
      e.source === 'estimate' ? 'Cost estimate' : 'Project brief',
      e.via,
      e.plan,
      e.total || '',
      e.value || '',
      e.details.map((d) => `${d.label}: ${d.value}`).join(' | '),
      e.notes,
    ]
      .map(cell)
      .join(',')
  );
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="sitecaliber-enquiries-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(`﻿${[head.map(cell).join(','), ...lines].join('\r\n')}`);
});

export default router;
