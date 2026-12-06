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

// Connect once per process (serverless instances reuse it between requests).
let ready;
app.use((_req, _res, next) => {
  ready ??= connectDB(process.env.MONGODB_URI);
  ready.then(() => next(), next);
});

app.use('/api', api);

export default app;
