import mongoose from 'mongoose';

// A project brief or cost estimate a visitor sent from the website, saved at
// the moment they tap "Send on WhatsApp" or "Send by email". The owner tracks
// each one from the desk: new, talking, won or lost, with notes and the deal value.
const detailSchema = new mongoose.Schema({ label: String, value: String }, { _id: false });

const enquirySchema = new mongoose.Schema(
  {
    source: { type: String, enum: ['brief', 'estimate'], required: true },
    via: { type: String, enum: ['whatsapp', 'email'], default: 'whatsapp' },
    name: { type: String, trim: true, maxlength: 80, default: '' },
    business: { type: String, trim: true, maxlength: 120, default: '' },
    details: { type: [detailSchema], default: [] },
    plan: { type: String, trim: true, maxlength: 60, default: '' },
    total: { type: Number, default: 0 }, // the estimate or suggested plan price
    status: { type: String, enum: ['new', 'talking', 'won', 'lost'], default: 'new', index: true },
    value: { type: Number, default: 0 }, // what the project was actually worth (owner)
    notes: { type: String, maxlength: 4000, default: '' },
    fingerprint: { type: String, index: true },
    ipHash: { type: String, default: '', index: true },
  },
  { timestamps: true }
);

export default mongoose.model('Enquiry', enquirySchema);
