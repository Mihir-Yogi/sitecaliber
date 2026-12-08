// Resizes and compresses a picture in the browser before it is uploaded, so
// a 10 MB phone photo becomes a few hundred KB and the website stays fast.
//   website screenshots: up to 1600 px wide, tall full-page shots allowed
//   designs: up to 2000 px on the long side
const LIMIT = 3.5 * 1024 * 1024; // stay well under the server's 4 MB cap

const toBlob = (canvas, type, q) => new Promise((ok) => canvas.toBlob(ok, type, q));

async function decode(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    // Older browsers: go through an <img>.
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

export async function prepareImage(file, kind) {
  if (!/^image\/(jpeg|png|webp|heic|heif|avif|gif)$/i.test(file.type) && !/\.(jpe?g|png|webp|heic|avif)$/i.test(file.name)) {
    throw new Error(`“${file.name}” isn’t an image.`);
  }
  let src;
  try {
    src = await decode(file);
  } catch {
    throw new Error(`“${file.name}” couldn’t be opened. Try saving it as JPG or PNG first.`);
  }
  const w0 = src.width;
  const h0 = src.height;
  let scale =
    kind === 'website' ? Math.min(1, 1600 / w0, 8000 / h0) : Math.min(1, 2000 / Math.max(w0, h0));

  for (let attempt = 0; attempt < 4; attempt++) {
    const width = Math.max(1, Math.round(w0 * scale));
    const height = Math.max(1, Math.round(h0 * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, width, height);
    const q = 0.84 - attempt * 0.08;
    let blob = await toBlob(canvas, 'image/webp', q);
    if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', q); // Safari without WebP encoding
    if (blob && blob.size <= LIMIT) {
      src.close?.();
      return { blob, width, height };
    }
    scale *= 0.8;
  }
  src.close?.();
  throw new Error(`“${file.name}” is too large even after shrinking it.`);
}

async function readJson(res, fallback) {
  const out = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(out.error || out.error?.message || fallback);
    err.status = res.status;
    throw err;
  }
  return out;
}

// Uploads one prepared image and returns { id, src, width, height }.
// With Cloudinary set up, the server hands out a signed ticket and the file
// goes straight to Cloudinary; otherwise it is stored by our own server.
export async function uploadImage({ blob, width, height }) {
  const { ticket } = await readJson(
    await fetch('/api/media/ticket', { method: 'POST', credentials: 'same-origin' }),
    'Upload failed. Please try again.'
  );
  if (ticket) {
    const form = new FormData();
    Object.entries(ticket.fields).forEach(([k, v]) => form.append(k, v));
    form.append('file', blob);
    let res;
    try {
      res = await fetch(ticket.url, { method: 'POST', body: form });
    } catch {
      throw new Error('Upload failed. Check your internet and try again.');
    }
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error?.message ? `Upload failed: ${out.error.message}` : 'Upload failed. Please try again.');
    return { id: ticket.id, src: out.secure_url, width: out.width || width, height: out.height || height };
  }
  const out = await readJson(
    await fetch(`/api/media?w=${width}&h=${height}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': blob.type },
      body: blob,
    }),
    'Upload failed. Please try again.'
  );
  return { ...out, src: `/api/media/${out.id}` };
}

// Removes an image that was uploaded but not saved (the server keeps it if a
// saved project uses it). Best effort: nothing to tell the owner if it fails.
export function discardImage(id) {
  fetch(`/api/work/media/${encodeURIComponent(id)}`, { method: 'DELETE', credentials: 'same-origin' }).catch(() => {});
}

export const mediaUrl = (im) => im?.src || (im?.id ? `/api/media/${im.id}` : '');
