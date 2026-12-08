import mongoose from 'mongoose';

// An uploaded image (already resized and compressed in the desk before upload).
// Images not attached to a project within a day are removed automatically, so
// an upload that was never saved doesn't take up space.
const mediaSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    type: { type: String, required: true },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    size: { type: Number, default: 0 },
    attached: { type: Boolean, default: false },
  },
  { timestamps: true }
);

mediaSchema.index({ createdAt: 1 }, { expireAfterSeconds: 24 * 3600, partialFilterExpression: { attached: false } });

export default mongoose.model('Media', mediaSchema);
