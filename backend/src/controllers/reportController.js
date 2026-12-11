const LocationReport = require('../models/LocationReport');
const PersonProfile = require('../models/PersonProfile');
const EmergencyCase = require('../models/EmergencyCase');
const User = require('../models/User');
const { hashQrToken } = require('../utils/token');
const { checkReportCooldown } = require('../middleware/rateLimiters');
const { sendAlertNotifications, getSocketServer } = require('../services/notificationService');

async function submitReport(req, res) {
  try {
    const { rawToken, coordinates, accuracyMeters, landmarkFallback, finderNote } = req.body;
    if (!rawToken || String(rawToken).trim().length < 16) {
      return res.status(400).json({ error: 'Valid QR token is required.' });
    }
    const qrTokenHash = hashQrToken(String(rawToken).trim());
    const cooldown = checkReportCooldown(req.ip, qrTokenHash);
    if (!cooldown.allowed) {
      return res.status(429).json({
        error: `Please wait ${cooldown.retryAfterSeconds}s before submitting another report.`,
      });
    }

    const profile = await PersonProfile.findOne({ qrTokenHash });
    if (!profile) return res.status(404).json({ error: 'QR code is invalid or revoked.' });

    const hasValidCoords =
      coordinates && typeof coordinates.lat === 'number' && typeof coordinates.lng === 'number';
    const safeLandmark = landmarkFallback ? String(landmarkFallback).trim() : '';
    if (!hasValidCoords && !safeLandmark) {
      return res.status(400).json({ error: 'Please share GPS location or select a nearby landmark.' });
    }

    let emergencyCase = await EmergencyCase.findOne({ personId: profile._id, status: 'OPEN' });
    if (!emergencyCase) {
      emergencyCase = await EmergencyCase.create({
        personId: profile._id,
        guardianId: profile.guardianId,
        eventId: profile.eventId || null,
        reportedByGuardian: false,
        description: finderNote ? String(finderNote).trim() : 'QR scanned and location reported.',
        lastSeenLocation: safeLandmark || 'GPS coordinates shared',
        status: 'OPEN',
      });
    }

    const report = await LocationReport.create({
      personId: profile._id,
      caseId: emergencyCase._id,
      coordinates: hasValidCoords ? { lat: coordinates.lat, lng: coordinates.lng } : { lat: null, lng: null },
      accuracyMeters: accuracyMeters ? Number(accuracyMeters) : null,
      landmarkFallback: safeLandmark,
      finderNote: finderNote ? String(finderNote).trim() : '',
      isVerified: false,
      status: 'ACTIVE',
    });

    profile.status = 'FOUND_PENDING_HANDOVER';
    await profile.save();

    const guardian = await User.findById(profile.guardianId).select('name email phone');
    if (guardian) {
      await sendAlertNotifications({
        recipient: guardian,
        person: profile,
        report,
        emergencyCase,
        eventId: profile.eventId,
        message: `HYTAG Alert: ${profile.fullName} was scanned ${
          safeLandmark ? `near ${safeLandmark}` : 'with GPS location shared'
        }.`,
        eventName: 'alert:location_report',
      });
    }

    return res.status(201).json({
      message: 'Location report sent to the owner/guardian. Thank you for helping!',
      reportId: String(report._id),
      expiresAt: report.expiresAt,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to submit location report.' });
  }
}

async function getReportsByPerson(req, res) {
  try {
    const reports = await LocationReport.find({ personId: req.params.personId }).sort({ createdAt: -1 });
    return res.json({ reports });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch location reports.' });
  }
}

async function updateReportStatus(req, res) {
  try {
    const { status } = req.body;
    if (!['RESOLVED', 'FALSE_ALERT', 'ACTIVE'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }
    const report = await LocationReport.findById(req.params.reportId);
    if (!report) return res.status(404).json({ error: 'Report not found.' });
    report.status = status;
    await report.save();

    const profile = await PersonProfile.findById(report.personId);
    if (profile && (status === 'RESOLVED' || status === 'FALSE_ALERT')) {
      const remaining = await LocationReport.countDocuments({ personId: profile._id, status: 'ACTIVE' });
      if (remaining === 0) {
        if (report.caseId) {
          await EmergencyCase.findByIdAndUpdate(report.caseId, { status, resolvedAt: new Date() });
        }
        profile.status = 'SAFE';
        await profile.save();
      }
    }

    const io = getSocketServer();
    if (io && profile) {
      io.to(`guardian:${String(profile.guardianId)}`).emit('alert:status_updated', {
        reportId: String(report._id),
        status,
      });
    }
    return res.json({ report });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update report.' });
  }
}

module.exports = { submitReport, getReportsByPerson, updateReportStatus };
