import mongoose from 'mongoose';

// Failed admin sign-ins per connection (hashed IP), so guessing the password
// gets locked out across every server instance. Rows delete themselves.
const loginAttemptSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  fails: { type: Number, default: 0 },
  lockedUntil: { type: Date, default: null },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export default mongoose.model('LoginAttempt', loginAttemptSchema);
