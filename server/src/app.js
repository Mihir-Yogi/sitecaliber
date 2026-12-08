import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB, wantsDb } from './db.js';
import api from './routes/api.js';

// The Express app on its own, so it can run as a normal server (index.js)
// or as a Vercel serverless function (api/index.js).
const app = express();
app.disable('x-powered-by'); // don't tell visitors which server software runs here

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '20kb' }));

// Real client IPs behind Vercel's proxy (used for review spam limits).
app.set('trust proxy', true);

// Connect once per process (serverless instances reuse it between requests).
// If the database can't be reached, say so instead of saving nowhere.
const NO_DB_NEEDED = new Set(['/api/health', '/api/content']);
app.use(async (req, res, next) => {
  if (!wantsDb() || NO_DB_NEEDED.has(req.path)) return next();
  if (await connectDB(process.env.MONGODB_URI)) return next();
  res.status(503).set('Retry-After', '5').json({ error: 'The server is busy for a moment. Please try again.' });
});

app.use('/api', api);

export default app;
