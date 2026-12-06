import mongoose from 'mongoose';

let connected = false;

export async function connectDB(uri) {
  if (!uri) {
    console.log('[db] MONGODB_URI not set, using in-memory store');
    return false;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
    connected = true;
    console.log('[db] MongoDB connected');
  } catch (err) {
    console.warn(`[db] MongoDB unavailable (${err.message}), using in-memory store`);
  }
  return connected;
}

export const isConnected = () => connected;
