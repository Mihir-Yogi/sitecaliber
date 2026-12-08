import crypto from 'node:crypto';

// Cloudinary holds the project images (free plan); MongoDB keeps only their ids.
// Set CLOUDINARY_URL (Cloudinary dashboard → API environment variable):
//   cloudinary://<api_key>:<api_secret>@<cloud_name>
// The secret never leaves the server: the desk asks for a one-off signature and
// then sends the file straight to Cloudinary, so it never passes through Vercel.
// Without CLOUDINARY_URL, images are stored in MongoDB instead (routes/media.js).

const FOLDER = 'sitecaliber';
const PREFIX = 'c-'; // image ids starting with this live on Cloudinary

function config() {
  // Forgive pasting the whole line from the dashboard ("CLOUDINARY_URL=…") or quotes.
  const raw = (process.env.CLOUDINARY_URL || '').trim().replace(/^CLOUDINARY_URL\s*=\s*/i, '').replace(/^['"]|['"]$/g, '');
  if (!raw) return null;
  try {
    const u = new URL(raw);
    const cfg = {
      cloud: u.hostname,
      key: decodeURIComponent(u.username),
      secret: decodeURIComponent(u.password),
    };
    const placeholder = /[<>*]/.test(cfg.key + cfg.secret); // "<your_api_secret>" or the masked "*****"
    if (placeholder) console.error('[cloudinary] CLOUDINARY_URL still has a placeholder; paste the real key and secret');
    return u.protocol === 'cloudinary:' && cfg.cloud && cfg.key && cfg.secret && !placeholder ? cfg : null;
  } catch {
    return null;
  }
}

export const cloudinaryOn = () => !!config();
export const isCloudId = (id) => typeof id === 'string' && /^c-[a-f0-9]{32}$/.test(id);
const publicId = (id) => `${FOLDER}/${id}`;

// Cloudinary's signature: the parameters sorted by name, joined as a query
// string, with the secret appended, hashed with SHA-1.
function sign(params, secret) {
  const base = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return crypto.createHash('sha1').update(base + secret).digest('hex');
}

// Everything the desk needs for one direct upload. The server picks the id, so
// a signature can only ever create that one image.
export function uploadTicket() {
  const cfg = config();
  if (!cfg) return null;
  const id = PREFIX + crypto.randomBytes(16).toString('hex');
  const params = {
    allowed_formats: 'jpg,png,webp',
    public_id: publicId(id),
    timestamp: Math.floor(Date.now() / 1000),
  };
  return {
    id,
    url: `https://api.cloudinary.com/v1_1/${cfg.cloud}/image/upload`,
    fields: { ...params, api_key: cfg.key, signature: sign(params, cfg.secret) },
  };
}

// Address the website shows. f_auto/q_auto let Cloudinary send the smallest
// format each browser supports (AVIF/WebP) at a sensible quality.
export function cloudUrl(id) {
  const cfg = config();
  return cfg ? `https://res.cloudinary.com/${cfg.cloud}/image/upload/f_auto,q_auto/${publicId(id)}` : '';
}

export async function destroyCloud(ids) {
  const cfg = config();
  if (!cfg) return;
  await Promise.all(
    ids.filter(isCloudId).map(async (id) => {
      const params = { invalidate: 'true', public_id: publicId(id), timestamp: Math.floor(Date.now() / 1000) };
      try {
        const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloud}/image/destroy`, {
          method: 'POST',
          body: new URLSearchParams({ ...params, api_key: cfg.key, signature: sign(params, cfg.secret) }),
        });
        if (!res.ok) console.error('[cloudinary] delete failed', id, res.status);
      } catch (err) {
        console.error('[cloudinary] delete failed', id, err.message);
      }
    })
  );
}
