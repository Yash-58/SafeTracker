const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, trim: true, lowercase: true, sparse: true, unique: true },
  phone: { type: String, trim: true, sparse: true, unique: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['GUARDIAN', 'EVENT_ADMIN', 'STAFF'], default: 'GUARDIAN' },
  createdAt: { type: Date, default: Date.now },
});

userSchema.pre('validate', function (next) {
  if (!this.email && !this.phone) {
    return next(new Error('Either email or phone is required.'));
  }
  next();
});

module.exports = mongoose.model('User', userSchema);
