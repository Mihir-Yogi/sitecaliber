import mongoose from 'mongoose';

// A review anyone can write. It shows on the site straight away; the owner
// hides or deletes reviews from the admin panel. ipHash is a one-way hash of
// the writer's IP, kept only to slow down spam, and is never sent to the site.
const reviewSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, required: true, trim: true, maxlength: 600 },
    business: { type: String, trim: true, maxlength: 80, default: '' },
    status: { type: String, enum: ['approved', 'hidden'], default: 'approved', index: true },
    ipHash: { type: String, default: '', index: true },
  },
  { timestamps: true }
);

export default mongoose.model('Review', reviewSchema);
