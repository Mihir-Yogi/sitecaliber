import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './db.js';
import api from './routes/api.js';

// The Express app on its own, so it can run as a normal server (index.js)
// or as a Vercel serverless function (api/index.js).
const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '20kb' }));

// Real client IPs behind Vercel's proxy (used for review spam limits).
app.set('trust proxy', true);

// Connect once per process (serverless instances reuse it between requests).
app.use((_req, _res, next) => {
  connectDB(process.env.MONGODB_URI).then(() => next(), () => next());
});

app.use('/api', api);

export default app;
