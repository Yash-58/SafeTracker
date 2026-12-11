const mongoose = require('mongoose');

const emergencyCaseSchema = new mongoose.Schema({
  personId: { type: mongoose.Schema.Types.ObjectId, ref: 'PersonProfile', required: true, index: true },
  guardianId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', default: null, index: true },
  reportedByGuardian: { type: Boolean, default: false },
  description: { type: String, trim: true, maxlength: 600, default: '' },
  lastSeenLocation: { type: String, trim: true, maxlength: 200, default: '' },
  lastSeenTime: { type: Date, default: Date.now },
  status: { type: String, enum: ['OPEN', 'RESOLVED', 'FALSE_ALERT'], default: 'OPEN', index: true },
  createdAt: { type: Date, default: Date.now },
  resolvedAt: { type: Date, default: null },
});

module.exports = mongoose.model('EmergencyCase', emergencyCaseSchema);
