import { Router } from 'express';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Work from '../models/Work.js';
import { isConnected } from '../db.js';
import { requireAdmin } from '../auth.js';
import { attachMedia, deleteMedia, mediaSrc } from './media.js';

// Real work for the website: built websites (curved wall) and designs (gallery).
// The public list is never cached, so whatever the owner saves shows at once.
const router = Router();
const memory = []; // used when MongoDB isn't configured (lost on restart)
const MAX_IMAGES = 12;

const view = (w) => ({
  id: String(w._id ?? w.id),
  kind: w.kind,
  title: w.title,
  category: w.category,
  url: w.url,
  phone: !!w.phone,
  ratio: cleanRatio(w.ratio),
  solo: !!w.solo,
  focus: cleanFocus(w.focus),
  images: (w.images || []).map((i) => ({ id: i.id, src: mediaSrc(i.id), width: i.width || 0, height: i.height || 0 })),
  published: w.published,
  date: w.createdAt,
});

// 0 = Auto (the wall picks); otherwise width / height of the block, 0.4–2.2.
const cleanRatio = (r) => (Number(r) > 0 ? Math.round(Math.min(2.2, Math.max(0.4, Number(r))) * 1000) / 1000 : 0);
const num = (v, lo, hi, d) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.min(hi, Math.max(lo, Number(v))) : d);
const cleanFocus = (f) => ({
  x: Math.round(num(f?.x, 0, 100, 50) * 10) / 10,
  y: Math.round(num(f?.y, 0, 100, 0) * 10) / 10,
  zoom: Math.round(num(f?.zoom, 1, 2.5, 1) * 100) / 100,
});

const clean = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

function cleanUrl(v) {
  let s = String(v ?? '').trim();
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  try {
    const u = new URL(s);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href.slice(0, 300) : null;
  } catch {
    return null;
  }
}

// Checks and tidies what the desk sends. Returns { data } or { error }.
function read(body, partial = false) {
  const b = body || {};
  const data = {};
  if (!partial || 'kind' in b) {
    if (!['website', 'design'].includes(b.kind)) return { error: 'Choose website or design.' };
    data.kind = b.kind;
  }
  if (!partial || 'title' in b) {
    data.title = clean(b.title, 80);
    if (!data.title) return { error: 'Give it a name.' };
  }
  if ('category' in b) data.category = clean(b.category, 40);
  if ('url' in b) {
    const url = cleanUrl(b.url);
    if (url === null) return { error: 'That link doesn’t look right. Example: https://example.com' };
    data.url = url;
  }
  if ('phone' in b) data.phone = !!b.phone;
  if ('ratio' in b) data.ratio = cleanRatio(b.ratio);
  if ('solo' in b) data.solo = !!b.solo;
  if ('focus' in b) data.focus = cleanFocus(b.focus);
  if ('published' in b) data.published = !!b.published;
  if (!partial || 'images' in b) {
    const images = (Array.isArray(b.images) ? b.images : [])
      .filter((i) => i && typeof i.id === 'string' && /^[a-zA-Z0-9-]{12,40}$/.test(i.id))
      .slice(0, MAX_IMAGES)
      .map((i) => ({ id: i.id, width: Math.max(0, Number(i.width) || 0), height: Math.max(0, Number(i.height) || 0) }));
    if (!images.length) return { error: 'Add at least one image.' };
    data.images = images;
  }
  return { data };
}

async function list(filter = {}) {
  if (isConnected()) return Work.find(filter).sort({ order: -1, createdAt: -1 }).limit(500).lean();
  return memory
    .filter((w) => Object.entries(filter).every(([k, v]) => w[k] === v))
    .sort((a, b) => b.order - a.order || b.createdAt - a.createdAt);
}

async function findOne(id) {
  if (isConnected()) return mongoose.isValidObjectId(id) ? Work.findById(id).lean() : null;
  return memory.find((w) => w.id === id) || null;
}

async function topOrder() {
  const [top] = await list();
  return (top?.order || 0) + 1;
}

// ---- Public ----
router.get('/', async (_req, res) => {
  try {
    const all = (await list({ published: true })).map(view);
    res.set('Cache-Control', 'no-store');
    res.json({
      websites: all.filter((w) => w.kind === 'website').map(({ published, ...w }) => w),
      designs: all.filter((w) => w.kind === 'design').map(({ published, ...w }) => w),
    });
  } catch (err) {
    console.error('[work]', err);
    res.status(500).json({ error: 'Could not load the work.' });
  }
});

// ---- Owner only ----
router.get('/all', requireAdmin, async (_req, res) => {
  try {
    res.json({ work: (await list()).map(view) });
  } catch (err) {
    console.error('[work]', err);
    res.status(500).json({ error: 'Could not load the work.' });
  }
});

router.post('/', requireAdmin, async (req, res) => {
  const { data, error } = read(req.body);
  if (error) return res.status(400).json({ error });
  try {
    data.order = await topOrder(); // new work goes to the top
    let saved;
    if (isConnected()) saved = (await Work.create(data)).toObject();
    else {
      saved = { category: '', url: '', phone: false, published: true, ...data, id: crypto.randomUUID(), createdAt: new Date() };
      memory.push(saved);
    }
    await attachMedia(data.images.map((i) => i.id));
    res.status(201).json({ work: view(saved) });
  } catch (err) {
    console.error('[work]', err);
    res.status(500).json({ error: 'Could not save. Please try again.' });
  }
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const { data, error } = read(req.body, true);
  if (error) return res.status(400).json({ error });
  try {
    const before = await findOne(req.params.id);
    if (!before) return res.status(404).json({ error: 'That work no longer exists.' });
    let saved;
    if (isConnected()) saved = await Work.findByIdAndUpdate(req.params.id, data, { new: true }).lean();
    else {
      Object.assign(before, data);
      saved = before;
    }
    if (data.images) {
      const keep = new Set(data.images.map((i) => i.id));
      await attachMedia([...keep]);
      await deleteMedia(before.images.map((i) => i.id).filter((id) => !keep.has(id)));
    }
    res.json({ work: view(saved) });
  } catch (err) {
    console.error('[work]', err);
    res.status(500).json({ error: 'Could not save. Please try again.' });
  }
});

// Swap places with the neighbour above or below (within the same kind).
router.post('/:id/move', requireAdmin, async (req, res) => {
  const dir = req.body?.dir === 'up' ? 'up' : 'down';
  try {
    const me = await findOne(req.params.id);
    if (!me) return res.status(404).json({ error: 'That work no longer exists.' });
    const same = await list({ kind: me.kind });
    const i = same.findIndex((w) => String(w._id ?? w.id) === req.params.id);
    const j = dir === 'up' ? i - 1 : i + 1;
    if (j < 0 || j >= same.length) return res.json({ ok: true });
    const other = same[j];
    // Give the pair distinct orders first, then swap them.
    let a = me.order;
    let b = other.order;
    if (a === b) {
      a = dir === 'up' ? b - 1 : b + 1;
    }
    if (isConnected()) {
      await Work.updateOne({ _id: me._id }, { order: b });
      await Work.updateOne({ _id: other._id }, { order: a });
    } else {
      me.order = b;
      other.order = a;
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('[work]', err);
    res.status(500).json({ error: 'Could not move it. Please try again.' });
  }
});

// An image uploaded in the editor and then removed (or the editor closed)
// before saving. Only deleted if no saved work uses it.
router.delete('/media/:mid', requireAdmin, async (req, res) => {
  const id = req.params.mid;
  if (!/^[a-zA-Z0-9-]{12,40}$/.test(id)) return res.status(400).json({ error: 'Bad image.' });
  try {
    const used = isConnected()
      ? await Work.exists({ 'images.id': id })
      : memory.some((w) => w.images.some((i) => i.id === id));
    if (!used) await deleteMedia([id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('[work]', err);
    res.status(500).json({ error: 'Could not remove the image.' });
  }
});

router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const before = await findOne(req.params.id);
    if (!before) return res.json({ ok: true });
    if (isConnected()) await Work.deleteOne({ _id: before._id });
    else memory.splice(memory.indexOf(before), 1);
    await deleteMedia(before.images.map((i) => i.id));
    res.json({ ok: true });
  } catch (err) {
    console.error('[work]', err);
    res.status(500).json({ error: 'Could not delete. Please try again.' });
  }
});

export default router;
