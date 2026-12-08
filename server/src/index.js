import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import app from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// --port=N (used by `npm run dev`) wins over PORT, so a PORT meant for the
// web dev server never moves the API off 5000.
const portArg = process.argv.find((a) => a.startsWith('--port='));
const PORT = Number(portArg?.split('=')[1]) || Number(process.env.PORT) || 5000;

// In production (npm start) the built React app is served from here too.
const dist = path.resolve(__dirname, '../../client/dist');
// Unknown addresses get the custom 404 page, the same as on Vercel.
if (fs.existsSync(dist)) {
  app.get('/desk', (_req, res) => res.set('X-Robots-Tag', 'noindex, nofollow').sendFile(path.join(dist, 'desk.html')));
  app.get('/privacy', (_req, res) => res.sendFile(path.join(dist, 'privacy.html')));
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (_req, res) => res.status(404).sendFile(path.join(dist, '404.html')));
}

app.listen(PORT, () => console.log(`[api] listening on http://localhost:${PORT}`));
