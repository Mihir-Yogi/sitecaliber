import crypto from 'node:crypto';
import DailyStat from './models/DailyStat.js';
import VisitMark from './models/VisitMark.js';
import { isConnected } from './db.js';

// Anonymous visit counting for the desk. Days follow India time.
const TZ = 'Asia/Kolkata';
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
export const dayKey = (d = new Date()) => fmt.format(d); // YYYY-MM-DD

// The last `n` day keys, oldest first.
export function lastDays(n, end = new Date()) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) out.push(dayKey(new Date(end.getTime() - i * 86400000)));
  return [...new Set(out)];
}

export const hash = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 32);

// Map keys can't hold dots in MongoDB.
const refKey = (host) => host.replace(/\./g, '·');
const refHost = (key) => key.replace(/·/g, '.');

// ---- In-memory fallback (no database) ----
const mem = new Map(); // day -> stat
const memMarks = new Map(); // key -> expiry ms
const blank = (day) => ({ day, views: 0, visitors: 0, enquiries: 0, contacts: { whatsapp: 0, email: 0, call: 0 }, devices: { mobile: 0, desktop: 0 }, refs: {} });
const memDay = (day) => {
  if (!mem.has(day)) mem.set(day, blank(day));
  return mem.get(day);
};

async function inc(day, fields) {
  if (isConnected()) {
    await DailyStat.updateOne({ day }, { $inc: fields }, { upsert: true });
    return;
  }
  const s = memDay(day);
  for (const [path, n] of Object.entries(fields)) {
    const parts = path.split('.');
    let o = s;
    while (parts.length > 1) {
      const k = parts.shift();
      o[k] ??= {};
      o = o[k];
    }
    o[parts[0]] = (o[parts[0]] || 0) + n;
  }
}

// True the first time this visitor is seen today.
async function firstToday(key) {
  if (isConnected()) {
    try {
      await VisitMark.create({ key, expiresAt: new Date(Date.now() + 2 * 86400000) });
      return true;
    } catch (e) {
      if (e?.code === 11000) return false;
      throw e;
    }
  }
  const now = Date.now();
  for (const [k, t] of memMarks) if (t < now) memMarks.delete(k);
  if (memMarks.has(key)) return false;
  memMarks.set(key, now + 2 * 86400000);
  return true;
}

export async function recordView({ ip, ua, ref, mobile }) {
  const day = dayKey();
  const fields = { views: 1 };
  if (await firstToday(`${day}:${hash(`${day}|${ip}|${ua}`)}`)) {
    fields.visitors = 1;
    fields[`devices.${mobile ? 'mobile' : 'desktop'}`] = 1;
    fields[`refs.${refKey(ref || 'direct')}`] = 1;
  }
  await inc(day, fields);
}

export const recordContact = (via) => inc(dayKey(), { [`contacts.${via}`]: 1 });
export const recordEnquiry = () => inc(dayKey(), { enquiries: 1 });

// Day-by-day numbers for the last `days` days, with totals and breakdowns.
export async function readStats(days) {
  const keys = lastDays(days);
  const rows = isConnected()
    ? await DailyStat.find({ day: { $in: keys } }).lean()
    : keys.map((k) => mem.get(k)).filter(Boolean);
  const byDay = new Map(rows.map((r) => [r.day, r]));

  const series = keys.map((day) => {
    const r = byDay.get(day) || blank(day);
    const c = r.contacts || {};
    return {
      day,
      views: r.views || 0,
      visitors: r.visitors || 0,
      enquiries: r.enquiries || 0,
      contacts: (c.whatsapp || 0) + (c.email || 0) + (c.call || 0),
    };
  });

  const sum = (f) => series.reduce((t, d) => t + d[f], 0);
  const refs = {};
  const devices = { mobile: 0, desktop: 0 };
  const contacts = { whatsapp: 0, email: 0, call: 0 };
  for (const r of rows) {
    const map = r.refs instanceof Map ? Object.fromEntries(r.refs) : r.refs || {};
    for (const [k, n] of Object.entries(map)) refs[refHost(k)] = (refs[refHost(k)] || 0) + n;
    for (const k of Object.keys(devices)) devices[k] += r.devices?.[k] || 0;
    for (const k of Object.keys(contacts)) contacts[k] += r.contacts?.[k] || 0;
  }

  return {
    days,
    series,
    totals: { views: sum('views'), visitors: sum('visitors'), contacts: sum('contacts'), enquiries: sum('enquiries') },
    refs: Object.entries(refs).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, n]) => ({ name, n })),
    devices,
    contacts,
  };
}
