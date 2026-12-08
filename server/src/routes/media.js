import { Router } from 'express';
import express from 'express';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Media from '../models/Media.js';
import { isConnected } from '../db.js';
import { requireAdmin } from '../auth.js';
import { uploadTicket, cloudUrl, isCloudId, destroyCloud } from '../cloudinary.js';

// Project images, used when Cloudinary isn't set up (see ../cloudinary.js). The desk resizes and compresses each picture before upload,
// so files stay small (well under Vercel's 4.5 MB request limit). Images are
// served with a year-long cache: an id never changes what it points to.
const router = Router();
const memory = new Map(); // used when MongoDB isn't configured (lost on restart)
const MAX_BYTES = 4 * 1024 * 1024;

// Trust the file's own first bytes, not the type the browser claims.
function sniff(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

const validId = (id) => (isConnected() ? mongoose.isValidObjectId(id) : /^[a-f0-9-]{36}$/.test(id));

// With Cloudinary set up, the desk asks here for a signed ticket and uploads
// the file straight to Cloudinary. Without it, the desk posts to POST / below.
router.post('/ticket', requireAdmin, (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ ticket: uploadTicket() });
});

router.post('/', requireAdmin, express.raw({ type: () => true, limit: MAX_BYTES }), async (req, res) => {
  try {
    const buf = Buffer.isBuffer(req.body) ? req.body : null;
    const type = buf && sniff(buf);
    if (!type) return res.status(400).json({ error: 'Please choose a JPG, PNG or WebP image.' });
    const width = Math.max(0, Math.min(20000, Number(req.query.w) || 0));
    const height = Math.max(0, Math.min(40000, Number(req.query.h) || 0));
    let id;
    if (isConnected()) {
      id = String((await Media.create({ data: buf, type, width, height, size: buf.length }))._id);
    } else {
      id = crypto.randomUUID();
      memory.set(id, { data: buf, type, width, height });
    }
    res.status(201).json({ id, width, height });
  } catch (err) {
    console.error('[media]', err);
    res.status(500).json({ error: 'Could not save the image. Please try again.' });
  }
});

router.get('/:id', async (req, res) => {
  const { id } = req.params;
  if (!validId(id)) return res.status(404).end();
  try {
    const m = isConnected() ? await Media.findById(id, { data: 1, type: 1 }).lean() : memory.get(id);
    if (!m) return res.status(404).end();
    // A Node Buffer (memory store) is used as it is; MongoDB hands back a Binary
    // whose .buffer holds the bytes. (Never read .buffer off a Node Buffer: that is
    // the whole shared memory pool, not this image.)
    const raw = m.data;
    const data = Buffer.isBuffer(raw) ? raw : Buffer.isBuffer(raw?.buffer) ? raw.buffer : Buffer.from(raw?.buffer ?? raw);
    res.set({
      'Content-Type': m.type,
      'Content-Length': data.length,
      'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(data);
  } catch (err) {
    console.error('[media]', err);
    res.status(500).end();
  }
});

// Used by the work routes: keep images a project uses, drop ones it no longer does.
// Where the website loads an image from.
export const mediaSrc = (id) => (isCloudId(id) ? cloudUrl(id) : `/api/media/${id}`);

export async function attachMedia(ids) {
  if (!ids.length) return;
  if (isConnected()) await Media.updateMany({ _id: { $in: ids.filter(mongoose.isValidObjectId) } }, { attached: true });
}

export async function deleteMedia(ids) {
  if (!ids.length) return;
  await destroyCloud(ids);
  if (isConnected()) await Media.deleteMany({ _id: { $in: ids.filter(mongoose.isValidObjectId) } });
  else ids.forEach((id) => memory.delete(id));
}

export default router;
