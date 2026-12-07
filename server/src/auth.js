import { Router } from 'express';
import crypto from 'node:crypto';
import LoginAttempt from './models/LoginAttempt.js';
import { isConnected } from './db.js';

// Admin sign-in for the desk.
//
// The password itself is never stored. The server keeps only a scrypt hash
// in ADMIN_PASSWORD_HASH (made with `npm run admin:hash`). Signing in sends
// the password once; the server checks it against the hash and sets an
// httpOnly session cookie that page scripts can't read. Nothing is kept in
// the browser's storage. Changing the hash signs every session out.

const COOKIE = '__Host-sc_desk';
const SESSION_MS = 8 * 60 * 60 * 1000; // 8 hours
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;
const FAIL_DELAY_MS = 700;

export const SCRYPT = { N: 2 ** 15, r: 8, p: 1, keylen: 64 };
const maxmem = (N, r) => 256 * N * r; // headroom over scrypt's 128*N*r

const b64u = (buf) => Buffer.from(buf).toString('base64url');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const scrypt = (password, salt, { N, r, p, keylen }) =>
  new Promise((resolve, reject) =>
    crypto.scrypt(password, salt, keylen, { N, r, p, maxmem: maxmem(N, r) }, (err, key) => (err ? reject(err) : resolve(key)))
  );

// "scrypt:N:r:p:salt:hash" (salt and hash in base64url).
export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password.normalize('NFKC'), salt, SCRYPT);
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, b64u(salt), b64u(key)].join(':');
}

// The hash is one long line, so copying it out of a terminal can add line
// breaks, spaces, quotes or the "ADMIN_PASSWORD_HASH=" name. All of that is
// ignored; only the scrypt:... part counts.
const HASH_RE = /scrypt:\d+:\d+:\d+:[A-Za-z0-9_-]{16,}:[A-Za-z0-9_-]{32,}/;
const storedHash = () => String(process.env.ADMIN_PASSWORD_HASH || '').replace(/\s+/g, '').match(HASH_RE)?.[0] || '';
const hashState = () => (!process.env.ADMIN_PASSWORD_HASH?.trim() ? 'missing' : storedHash() ? 'ok' : 'invalid');

const parseHash = (stored) => {
  const [alg, N, r, p, salt, hash] = String(stored || '').split(':');
  if (alg !== 'scrypt' || !salt || !hash) return null;
  const opts = { N: Number(N), r: Number(r), p: Number(p) };
  if (![opts.N, opts.r, opts.p].every((n) => Number.isInteger(n) && n > 0 && n <= 2 ** 20)) return null;
  return { ...opts, salt: Buffer.from(salt, 'base64url'), hash: Buffer.from(hash, 'base64url') };
};

async function checkPassword(password) {
  const h = parseHash(storedHash());
  if (!h) return false;
  const key = await scrypt(String(password).normalize('NFKC'), h.salt, { N: h.N, r: h.r, p: h.p, keylen: h.hash.length });
  return crypto.timingSafeEqual(key, h.hash);
}

// ---- Session tokens: "expiry.nonce.signature", signed with a key derived
// from the stored hash, so no extra secret is needed. ----
const signingKey = () => crypto.createHash('sha256').update(`sitecaliber-desk-session:${storedHash()}`).digest();
const sign = (payload) => crypto.createHmac('sha256', signingKey()).update(payload).digest('base64url');

const makeToken = () => {
  const payload = `${Date.now() + SESSION_MS}.${b64u(crypto.randomBytes(18))}`;
  return `${payload}.${sign(payload)}`;
};

const validToken = (token) => {
  if (!storedHash()) return false;
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return false;
  const payload = `${parts[0]}.${parts[1]}`;
  const want = Buffer.from(sign(payload));
  const got = Buffer.from(parts[2]);
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return false;
  return Number(parts[0]) > Date.now();
};

const readCookie = (req, name) => {
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return '';
};

const setSession = (res, token, maxAgeMs) => {
  res.append(
    'Set-Cookie',
    `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${Math.floor(maxAgeMs / 1000)}`
  );
};

// Requests that change things must come from this site's own pages.
const sameOrigin = (req) => {
  const origin = req.get('origin');
  if (!origin) return req.get('sec-fetch-site') !== 'cross-site';
  try {
    return new URL(origin).host === req.get('host');
  } catch {
    return false;
  }
};

export function requireAdmin(req, res, next) {
  res.set('Cache-Control', 'no-store');
  if (!validToken(readCookie(req, COOKIE))) return res.status(401).json({ error: 'Please sign in again.' });
  if (req.method !== 'GET' && !sameOrigin(req)) return res.status(403).json({ error: 'Not allowed.' });
  next();
}

// ---- Lockout after repeated wrong passwords (per hashed IP). ----
const memoryAttempts = new Map();
const ipKey = (req) => crypto.createHash('sha256').update(`sitecaliber-login:${req.ip || ''}`).digest('hex').slice(0, 32);

async function getAttempt(key) {
  if (isConnected()) return LoginAttempt.findOne({ key }).lean();
  const a = memoryAttempts.get(key);
  return a && a.expiresAt > new Date() ? a : null;
}

async function recordFail(key) {
  const prev = await getAttempt(key);
  const fails = (prev?.fails || 0) + 1;
  const lockedUntil = fails >= MAX_FAILS ? new Date(Date.now() + LOCK_MS) : null;
  const next = { key, fails: lockedUntil ? 0 : fails, lockedUntil, expiresAt: new Date(Date.now() + LOCK_MS) };
  if (isConnected()) await LoginAttempt.updateOne({ key }, next, { upsert: true });
  else memoryAttempts.set(key, next);
  return lockedUntil;
}

async function clearFails(key) {
  if (isConnected()) await LoginAttempt.deleteOne({ key });
  else memoryAttempts.delete(key);
}

const minutesLeft = (until) => Math.max(1, Math.ceil((new Date(until) - Date.now()) / 60000));

export const adminRouter = Router();

adminRouter.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

adminRouter.get('/session', (req, res) => {
  res.json({ signedIn: validToken(readCookie(req, COOKIE)), ready: !!parseHash(storedHash()), setup: hashState() });
});

adminRouter.post('/login', async (req, res) => {
  if (!sameOrigin(req)) return res.status(403).json({ error: 'Not allowed.' });
  if (!parseHash(storedHash())) {
    return res.status(503).json({
      error:
        hashState() === 'missing'
          ? 'The admin password is not set up yet (ADMIN_PASSWORD_HASH).'
          : 'ADMIN_PASSWORD_HASH is set, but it is not a hash from "npm run admin:hash". Make a new one and paste the whole scrypt:… line.',
    });
  }

  const password = String(req.body?.password ?? '');
  if (!password || password.length > 200) return res.status(400).json({ error: 'Enter your password.' });

  const key = ipKey(req);
  try {
    const a = await getAttempt(key);
    if (a?.lockedUntil && new Date(a.lockedUntil) > new Date()) {
      return res.status(429).json({ error: `Too many wrong tries. Try again in ${minutesLeft(a.lockedUntil)} minutes.` });
    }

    if (!(await checkPassword(password))) {
      const locked = await recordFail(key);
      await sleep(FAIL_DELAY_MS);
      return locked
        ? res.status(429).json({ error: `Too many wrong tries. Try again in ${minutesLeft(locked)} minutes.` })
        : res.status(401).json({ error: 'Wrong password.' });
    }

    await clearFails(key);
    setSession(res, makeToken(), SESSION_MS);
    res.json({ ok: true });
  } catch (err) {
    console.error('[admin]', err);
    res.status(500).json({ error: 'Could not sign in right now. Please try again.' });
  }
});

adminRouter.post('/logout', (req, res) => {
  setSession(res, '', 0);
  res.json({ ok: true });
});
