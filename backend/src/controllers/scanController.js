const PersonProfile = require('../models/PersonProfile');
const { hashQrToken } = require('../utils/token');

const DEFAULT_LANDMARKS = ['Main Gate', 'Help Desk', 'Police Booth', 'Food Court', 'Exit Gate'];

const DEMO_PROFILES = {
  'demo-family': {
    id: 'demo-family',
    category: 'Family',
    fullName: 'Aarav Chauhan',
    firstName: 'Aarav',
    relationOrTag: 'Child • Age 8',
    age: 8,
    bloodGroupOrMedicalNotes: 'No known allergies',
    handoverInstructions: 'Please stay near a Help Desk or Police Booth and call or WhatsApp the parent.',
    photoUrl: '/images/family-safety.jpg',
    status: 'SAFE',
    qrVersion: 1,
    parentName: 'Yash Chauhan',
    parentPhone: '+919876543210',
  },
  'demo-animals': {
    id: 'demo-animals',
    category: 'Animals',
    fullName: 'Buddy',
    firstName: 'Buddy',
    relationOrTag: 'Dog • Labrador',
    age: null,
    bloodGroupOrMedicalNotes: null,
    handoverInstructions: 'Friendly Labrador. Please keep safe and call or WhatsApp owner.',
    photoUrl: '/images/animal-safety.jpg',
    status: 'SAFE',
    qrVersion: 1,
    parentName: 'Yash Chauhan',
    parentPhone: '+919876543210',
  },
  'demo-vehicle': {
    id: 'demo-vehicle',
    category: 'Vehicle',
    fullName: 'Honda City (UK 08 AB 4521)',
    firstName: 'Honda City',
    relationOrTag: 'White Sedan',
    age: null,
    bloodGroupOrMedicalNotes: null,
    handoverInstructions: 'If parked in a restricted zone or emergency, please call or WhatsApp the owner.',
    photoUrl: '/images/vehicle-safety.jpg',
    status: 'SAFE',
    qrVersion: 1,
    parentName: 'Yash Chauhan',
    parentPhone: '+919876543210',
  },
  'demo-luggage': {
    id: 'demo-luggage',
    category: 'Luggage',
    fullName: 'Blue Trolley Bag',
    firstName: 'Blue Trolley Bag',
    relationOrTag: 'Samsonite • 20kg',
    age: null,
    bloodGroupOrMedicalNotes: null,
    handoverInstructions: 'If found unattended, please notify the owner or deposit at Help Desk.',
    photoUrl: '/images/luggage-safety.jpg',
    status: 'SAFE',
    qrVersion: 1,
    parentName: 'Yash Chauhan',
    parentPhone: '+919876543210',
  },
};

async function scanByToken(req, res) {
  try {
    const rawToken = String(req.params.rawToken || '').trim();
    if (!rawToken) {
      return res.status(400).json({ error: 'Invalid QR code.' });
    }

    if (DEMO_PROFILES[rawToken]) {
      return res.json({
        person: DEMO_PROFILES[rawToken],
        event: {
          id: null,
          name: 'Haridwar Kumbh Safety',
          venue: 'Haridwar, Uttarakhand',
          landmarks: DEFAULT_LANDMARKS,
        },
        emergencyHelpline: '112',
        isDemo: true,
      });
    }

    if (rawToken.length < 16) {
      return res.status(400).json({ error: 'Invalid QR code.' });
    }

    const qrTokenHash = hashQrToken(rawToken);
    const profile = await PersonProfile.findOne({ qrTokenHash })
      .populate('eventId', 'name venue landmarks active')
      .populate('guardianId', 'name phone');

    if (!profile) {
      return res.status(404).json({ error: 'This HYTAG QR code is invalid or has been revoked.' });
    }

    const firstName = profile.fullName.trim().split(/\s+/)[0];
    const event = profile.eventId;
    const guardian = profile.guardianId;
    const contactPhone =
      profile.allowDirectContact !== false
        ? profile.emergencyContactPhone || guardian?.phone || ''
        : '';

    return res.json({
      person: {
        id: String(profile._id),
        category: profile.category || 'Family',
        fullName: profile.fullName,
        firstName,
        relationOrTag: profile.relationOrTag,
        age: profile.shareAge ? profile.age : null,
        bloodGroupOrMedicalNotes: profile.shareMedicalNotes ? profile.bloodGroupOrMedicalNotes : null,
        handoverInstructions: profile.handoverInstructions,
        photoUrl: profile.photoUrl || null,
        status: profile.status,
        qrVersion: profile.qrVersion,
        parentName: guardian?.name || 'Parent / Guardian',
        parentPhone: contactPhone || null,
      },
      event: event
        ? {
            id: String(event._id),
            name: event.name,
            venue: event.venue,
            landmarks: event.landmarks?.length ? event.landmarks : DEFAULT_LANDMARKS,
          }
        : { id: null, name: null, venue: null, landmarks: DEFAULT_LANDMARKS },
      emergencyHelpline: '112',
    });
  } catch (err) {
    return res.status(500).json({ error: 'Unable to load HYTAG profile.' });
  }
}

module.exports = { scanByToken };
