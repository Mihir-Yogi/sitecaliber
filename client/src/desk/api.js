// Talks to the server as the signed-in owner. The session lives in an
// httpOnly cookie the server set; this page never sees or stores a secret.
export async function api(path, opts = {}) {
  const res = await fetch(`/api${path}`, {
    ...opts,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(out.error || 'Something went wrong. Please try again.');
    err.status = res.status;
    throw err;
  }
  return out;
}

export const send = (path, method, body) => api(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
