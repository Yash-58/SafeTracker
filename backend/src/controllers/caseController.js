const EmergencyCase = require('../models/EmergencyCase');
const PersonProfile = require('../models/PersonProfile');
const LocationReport = require('../models/LocationReport');
const User = require('../models/User');
const { sendAlertNotifications } = require('../services/notificationService');

async function reportMissing(req, res) {
  try {
    const { personId, description, lastSeenLocation, lastSeenTime } = req.body;
    const profile = await PersonProfile.findById(personId);
    if (!profile) return res.status(404).json({ error: 'Profile not found.' });
    profile.status = 'MISSING';
    await profile.save();

    const emergencyCase = await EmergencyCase.create({
      personId: profile._id,
      guardianId: profile.guardianId,
      eventId: profile.eventId || null,
      reportedByGuardian: true,
      description: description || 'Reported missing.',
      lastSeenLocation: lastSeenLocation || '',
      lastSeenTime: lastSeenTime ? new Date(lastSeenTime) : new Date(),
      status: 'OPEN',
    });

    const guardian = await User.findById(profile.guardianId).select('name email phone');
    if (guardian) {
      await sendAlertNotifications({
        recipient: guardian,
        person: profile,
        emergencyCase,
        eventId: profile.eventId,
        message: `Missing alert opened for ${profile.fullName}.`,
        eventName: 'case:missing_opened',
      });
    }
    return res.status(201).json({ emergencyCase });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create missing case.' });
  }
}

async function listCases(req, res) {
  try {
    const filter = req.query.eventId ? { eventId: req.query.eventId } : { guardianId: req.user.id };
    const cases = await EmergencyCase.find(filter)
      .populate('personId', 'fullName category relationOrTag age status')
      .sort({ createdAt: -1 });
    const personIds = cases.map((c) => c.personId?._id).filter(Boolean);
    const reports = await LocationReport.find({ personId: { $in: personIds } })
      .populate('personId', 'fullName category')
      .sort({ createdAt: -1 });
    return res.json({ cases, reports });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch cases.' });
  }
}

module.exports = { reportMissing, listCases };
