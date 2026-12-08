import mongoose from 'mongoose';

// With MONGODB_URI set, everything is stored in MongoDB, always. If the
// connection isn't ready (a serverless instance waking up, or a dropped link
// being restored), requests wait for it; if it can't be reached they fail with
// "try again" rather than saving somewhere temporary that would vanish.
// Without MONGODB_URI (local testing), an in-memory store is used instead.

const WAIT_MS = 10_000;
let pending = null;
let indexed = false;

export const wantsDb = () => !!process.env.MONGODB_URI;

// Resolves true once connected, false if MongoDB couldn't be reached.
export function connectDB(uri) {
  if (!uri) return Promise.resolve(false);
  const c = mongoose.connection;
  if (c.readyState === 1) return Promise.resolve(true);
  if (pending) return pending;

  pending = (async () => {
    try {
      if (c.readyState === 0 || c.readyState === 3) {
        await mongoose.connect(uri, { serverSelectionTimeoutMS: WAIT_MS });
      } else {
        // Already (re)connecting: wait for it to finish.
        await new Promise((ok, fail) => {
          const t = setTimeout(() => fail(new Error('timed out')), WAIT_MS);
          c.once('connected', () => {
            clearTimeout(t);
            ok();
          });
        });
      }
      if (!indexed) {
        indexed = true;
        console.log('[db] MongoDB connected');
        // Keep indexes in step with the models (drops ones a model no longer has).
        Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes().catch((e) => console.warn(`[db] index sync ${m.modelName}: ${e.message}`))));
      }
      return true;
    } catch (err) {
      console.error(`[db] MongoDB unavailable: ${err.message}`);
      return false;
    } finally {
      pending = null;
    }
  })();
  return pending;
}

// Routes use this to choose MongoDB or the in-memory store. It follows the
// configuration, not the live link: a configured database is never swapped
// for memory, so nothing saved can quietly disappear.
export const isConnected = wantsDb;

export const dbState = () => (!wantsDb() ? 'memory' : mongoose.connection.readyState === 1 ? 'mongodb' : 'connecting');
