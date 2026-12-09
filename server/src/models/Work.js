import mongoose from 'mongoose';

// One piece of real work shown on the website.
//   website: a site that was built; its first image goes on the curved wall,
//            and the link (if any) opens the live site.
//   design:  a design without a link (Instagram post, business card, poster…),
//            shown in the design gallery; several images make a small set.
// Higher `order` shows first; new work gets the top spot.
const imageSchema = new mongoose.Schema(
  { id: { type: String, required: true }, width: Number, height: Number },
  { _id: false }
);

const workSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['website', 'design'], required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    category: { type: String, trim: true, maxlength: 40, default: '' },
    url: { type: String, trim: true, maxlength: 300, default: '' },
    phone: { type: Boolean, default: false }, // website screenshot taken on a phone
    // Wall framing for websites: the block's shape (width / height, 0 = Auto),
    // whether it stands alone at full height, and which part of the screenshot
    // shows in it (x/y 0–100, zoom 1–2.5).
    ratio: { type: Number, default: 0 },
    solo: { type: Boolean, default: false },
    focus: { x: { type: Number, default: 50 }, y: { type: Number, default: 0 }, zoom: { type: Number, default: 1 } },
    images: { type: [imageSchema], default: [] },
    published: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0, index: true },
  },
  { timestamps: true }
);

export default mongoose.model('Work', workSchema);
