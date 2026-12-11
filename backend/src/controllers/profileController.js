const PersonProfile = require('../models/PersonProfile');
const Event = require('../models/Event');
const { generateQrTokenPair } = require('../utils/token');

function serializeProfile(doc) {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  delete obj.qrTokenHash;
  return obj;
}

async function listProfiles(req, res) {
  try {
    const { eventId } = req.query;
    const filter = eventId ? { eventId } : { guardianId: req.user.id };
    const profiles = await PersonProfile.find(filter)
      .select('-qrTokenHash')
      .populate('eventId', 'name venue')
      .sort({ createdAt: -1 });
    return res.json({ profiles });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch profiles.' });
  }
}

async function createProfile(req, res) {
  try {
    const {
      category,
      fullName,
      relationOrTag,
      age,
      shareAge,
      bloodGroupOrMedicalNotes,
      shareMedicalNotes,
      handoverInstructions,
      emergencyContactPhone,
      allowDirectContact,
      photoUrl,
      eventId,
    } = req.body;

    if (!fullName || !String(fullName).trim()) {
      return res.status(400).json({ error: 'Name is required.' });
    }

    const { rawToken, qrTokenHash } = generateQrTokenPair();
    const profile = await PersonProfile.create({
      guardianId: req.user.id,
      eventId: eventId || null,
      category: ['Family', 'Vehicle', 'Luggage', 'Animals'].includes(category) ? category : 'Family',
      fullName: String(fullName).trim(),
      relationOrTag: relationOrTag ? String(relationOrTag).trim() : 'Family Member',
      age: age !== undefined && age !== null && age !== '' ? Number(age) : null,
      shareAge: shareAge !== undefined ? Boolean(shareAge) : true,
      bloodGroupOrMedicalNotes: bloodGroupOrMedicalNotes ? String(bloodGroupOrMedicalNotes).trim() : '',
      shareMedicalNotes: Boolean(shareMedicalNotes),
      handoverInstructions: handoverInstructions ? String(handoverInstructions).trim() : undefined,
      emergencyContactPhone: emergencyContactPhone ? String(emergencyContactPhone).trim() : '',
      allowDirectContact: allowDirectContact !== undefined ? Boolean(allowDirectContact) : true,
      photoUrl: photoUrl ? String(photoUrl).trim() : '',
      qrTokenHash,
      qrVersion: 1,
      status: 'SAFE',
    });

    return res.status(201).json({ profile: serializeProfile(profile), rawToken });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create profile.' });
  }
}

async function updateProfile(req, res) {
  try {
    const profile = await PersonProfile.findById(req.params.id);
    if (!profile) return res.status(404).json({ error: 'Profile not found.' });
    if (String(profile.guardianId) !== String(req.user.id)) {
      return res.status(403).json({ error: 'Not authorized.' });
    }
    const fields = [
      'category', 'fullName', 'relationOrTag', 'age', 'shareAge',
      'bloodGroupOrMedicalNotes', 'shareMedicalNotes', 'handoverInstructions', 'photoUrl', 'status', 'eventId',
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) profile[f] = req.body[f];
    }
    await profile.save();
    return res.json({ profile: serializeProfile(profile) });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update profile.' });
  }
}

async function regenerateQr(req, res) {
  try {
    const profile = await PersonProfile.findById(req.params.id);
    if (!profile) return res.status(404).json({ error: 'Profile not found.' });
    if (String(profile.guardianId) !== String(req.user.id)) {
      return res.status(403).json({ error: 'Not authorized.' });
    }
    const { rawToken, qrTokenHash } = generateQrTokenPair();
    profile.qrTokenHash = qrTokenHash;
    profile.qrVersion += 1;
    await profile.save();
    return res.json({ profile: serializeProfile(profile), rawToken });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to regenerate QR.' });
  }
}

async function bulkImportProfiles(req, res) {
  try {
    const { eventId, rows } = req.body;
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ error: 'Provide a non-empty rows array.' });
    }
    if (eventId) {
      const ev = await Event.findById(eventId);
      if (!ev) return res.status(404).json({ error: 'Event not found.' });
    }
    const items = [];
    for (const row of rows) {
      const fullName = String(row.fullName || row.name || '').trim();
      if (!fullName) continue;
      const { rawToken, qrTokenHash } = generateQrTokenPair();
      const profile = await PersonProfile.create({
        guardianId: req.user.id,
        eventId: eventId || null,
        category: row.category || 'Family',
        fullName,
        relationOrTag: String(row.relationOrTag || row.tag || 'Participant').trim(),
        age: row.age ? Number(row.age) : null,
        bloodGroupOrMedicalNotes: row.bloodGroupOrMedicalNotes ? String(row.bloodGroupOrMedicalNotes).trim() : '',
        shareMedicalNotes: Boolean(row.shareMedicalNotes),
        qrTokenHash,
        qrVersion: 1,
        status: 'SAFE',
      });
      items.push({ profile: serializeProfile(profile), rawToken });
    }
    return res.status(201).json({ importedCount: items.length, items });
  } catch (err) {
    return res.status(500).json({ error: 'Bulk import failed.' });
  }
}

module.exports = { listProfiles, createProfile, updateProfile, regenerateQr, bulkImportProfiles };
