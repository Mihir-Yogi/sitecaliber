import mongoose from 'mongoose';

let connected = false;
let lastTry = 0;
let pending = null;
const RETRY_MS = 30_000;

// Connects once and reuses it. If MongoDB was unreachable, it tries again
// (at most every 30 seconds) instead of staying on the in-memory store.
export function connectDB(uri) {
  if (!uri) {
    if (!lastTry) console.log('[db] MONGODB_URI not set, using in-memory store');
    lastTry = Date.now();
    return Promise.resolve(false);
  }
  if (connected) return Promise.resolve(true);
  if (pending) return pending;
  if (lastTry && Date.now() - lastTry < RETRY_MS) return Promise.resolve(false);

  lastTry = Date.now();
  pending = mongoose
    .connect(uri, { serverSelectionTimeoutMS: 4000 })
    .then(async () => {
      connected = true;
      console.log('[db] MongoDB connected');
      // Keep indexes in step with the models (drops ones a model no longer has).
      await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes().catch((e) => console.warn(`[db] index sync ${m.modelName}: ${e.message}`))));
      return true;
    })
    .catch((err) => {
      console.warn(`[db] MongoDB unavailable (${err.message}), using in-memory store`);
      mongoose.disconnect().catch(() => {});
      return false;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

export const isConnected = () => connected && mongoose.connection.readyState === 1;
