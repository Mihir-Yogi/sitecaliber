import mongoose from 'mongoose';

// Marks that an anonymous visitor (a one-way daily hash, which changes every
// day) was already counted today, so reloads don't count twice. Deleted
// automatically after two days.
const visitMarkSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true }, // day + hash
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export default mongoose.model('VisitMark', visitMarkSchema);
