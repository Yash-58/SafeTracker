const mongoose = require('mongoose');

const DEFAULT_LANDMARKS = ['Main Gate', 'Help Desk', 'Police Booth', 'Food Court', 'Exit Gate'];

const eventSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 140 },
  venue: { type: String, required: true, trim: true, maxlength: 200 },
  organizerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  landmarks: { type: [String], default: DEFAULT_LANDMARKS },
  active: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Event', eventSchema);
