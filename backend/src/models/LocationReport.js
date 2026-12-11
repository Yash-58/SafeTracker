const mongoose = require('mongoose');

const DEFAULT_REPORT_TTL_MS = 4 * 60 * 60 * 1000;

const locationReportSchema = new mongoose.Schema({
  personId: { type: mongoose.Schema.Types.ObjectId, ref: 'PersonProfile', required: true, index: true },
  caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmergencyCase', default: null, index: true },
  coordinates: {
    lat: { type: Number, min: -90, max: 90, default: null },
    lng: { type: Number, min: -180, max: 180, default: null },
  },
  accuracyMeters: { type: Number, min: 0, default: null },
  landmarkFallback: { type: String, trim: true, maxlength: 120, default: '' },
  finderNote: { type: String, trim: true, maxlength: 400, default: '' },
  isVerified: { type: Boolean, default: false },
  status: { type: String, enum: ['ACTIVE', 'RESOLVED', 'FALSE_ALERT'], default: 'ACTIVE', index: true },
  createdAt: { type: Date, default: Date.now },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + DEFAULT_REPORT_TTL_MS),
    index: { expireAfterSeconds: 0 },
  },
});

module.exports = mongoose.model('LocationReport', locationReportSchema);
