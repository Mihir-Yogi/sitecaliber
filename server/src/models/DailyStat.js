import mongoose from 'mongoose';

// One row per day (India time) of anonymous visit counts. No cookies, no
// personal data: just numbers, where visitors came from and their device type.
const dailyStatSchema = new mongoose.Schema(
  {
    day: { type: String, required: true, unique: true }, // YYYY-MM-DD
    views: { type: Number, default: 0 },
    visitors: { type: Number, default: 0 },
    enquiries: { type: Number, default: 0 },
    contacts: { whatsapp: { type: Number, default: 0 }, email: { type: Number, default: 0 }, call: { type: Number, default: 0 } },
    devices: { mobile: { type: Number, default: 0 }, desktop: { type: Number, default: 0 } },
    refs: { type: Map, of: Number, default: {} }, // referring site -> visitors
  },
  { minimize: false }
);

export default mongoose.model('DailyStat', dailyStatSchema);
