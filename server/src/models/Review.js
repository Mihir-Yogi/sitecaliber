import mongoose from 'mongoose';

// One review per Google account. Email is kept for contact only and is
// never sent to the public site.
const reviewSchema = new mongoose.Schema(
  {
    sub: { type: String, required: true, unique: true }, // Google account id
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, trim: true, lowercase: true, maxlength: 200 },
    picture: { type: String, maxlength: 500, default: '' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, required: true, trim: true, maxlength: 600 },
    business: { type: String, trim: true, maxlength: 80, default: '' },
    status: { type: String, enum: ['approved', 'pending', 'hidden'], default: 'approved' },
  },
  { timestamps: true }
);

export default mongoose.model('Review', reviewSchema);
