const mongoose = require('mongoose');

const personProfileSchema = new mongoose.Schema({
  guardianId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', default: null, index: true },
  category: {
    type: String,
    enum: ['Family', 'Vehicle', 'Luggage', 'Animals'],
    default: 'Family',
  },
  fullName: { type: String, required: true, trim: true, maxlength: 120 },
  relationOrTag: { type: String, trim: true, maxlength: 80, default: 'Family Member' },
  age: { type: Number, min: 0, max: 130, default: null },
  shareAge: { type: Boolean, default: true },
  bloodGroupOrMedicalNotes: { type: String, trim: true, maxlength: 300, default: '' },
  shareMedicalNotes: { type: Boolean, default: false },
  handoverInstructions: {
    type: String,
    trim: true,
    maxlength: 400,
    default: 'Please stay in a well-lit public area or escort to the nearest Help Desk / Police Booth.',
  },
  emergencyContactPhone: { type: String, trim: true, maxlength: 25, default: '' },
  allowDirectContact: { type: Boolean, default: true },
  photoUrl: { type: String, trim: true, default: '' },
  qrTokenHash: { type: String, required: true, unique: true, index: true },
  qrVersion: { type: Number, default: 1, min: 1 },
  status: {
    type: String,
    enum: ['SAFE', 'MISSING', 'FOUND_PENDING_HANDOVER'],
    default: 'SAFE',
  },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('PersonProfile', personProfileSchema);
