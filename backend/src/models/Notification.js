const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  personId: { type: mongoose.Schema.Types.ObjectId, ref: 'PersonProfile', required: true },
  reportId: { type: mongoose.Schema.Types.ObjectId, ref: 'LocationReport', default: null },
  channel: { type: String, enum: ['SOCKET', 'SMS', 'WHATSAPP', 'EMAIL'], required: true },
  message: { type: String, required: true, maxlength: 500 },
  deliveryStatus: { type: String, enum: ['SENT', 'MOCKED', 'FAILED', 'SKIPPED'], default: 'SENT' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Notification', notificationSchema);
