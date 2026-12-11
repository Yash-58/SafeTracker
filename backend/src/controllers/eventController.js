const Event = require('../models/Event');
const PersonProfile = require('../models/PersonProfile');
const EmergencyCase = require('../models/EmergencyCase');
const LocationReport = require('../models/LocationReport');

async function createEvent(req, res) {
  try {
    const { name, venue, landmarks } = req.body;
    if (!name || !venue) return res.status(400).json({ error: 'Name and venue are required.' });
    const event = await Event.create({
      name: String(name).trim(),
      venue: String(venue).trim(),
      organizerId: req.user.id,
      ...(Array.isArray(landmarks) && landmarks.length ? { landmarks } : {}),
    });
    return res.status(201).json({ event });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create event.' });
  }
}

async function listEvents(req, res) {
  try {
    const events = await Event.find({ organizerId: req.user.id }).sort({ createdAt: -1 });
    return res.json({ events });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch events.' });
  }
}

async function updateEvent(req, res) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found.' });
    if (Array.isArray(req.body.landmarks)) event.landmarks = req.body.landmarks;
    await event.save();
    return res.json({ event });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update event.' });
  }
}

async function getEventDashboard(req, res) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found.' });
    const profiles = await PersonProfile.find({ eventId: event._id }).select('-qrTokenHash');
    const personIds = profiles.map((p) => p._id);
    const cases = await EmergencyCase.find({ personId: { $in: personIds } }).populate('personId', 'fullName');
    const reports = await LocationReport.find({ personId: { $in: personIds }, status: 'ACTIVE' }).populate('personId', 'fullName');
    return res.json({ event, profiles, cases, reports });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load event dashboard.' });
  }
}

module.exports = { createEvent, listEvents, updateEvent, getEventDashboard };
