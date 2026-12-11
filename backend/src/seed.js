require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { connectDB } = require('./config/db');
const { generateQrTokenPair } = require('./utils/token');

const User = require('./models/User');
const PersonProfile = require('./models/PersonProfile');
const Event = require('./models/Event');
const EmergencyCase = require('./models/EmergencyCase');
const LocationReport = require('./models/LocationReport');
const Notification = require('./models/Notification');

async function seed() {
  await connectDB();

  let demoUser = await User.findOne({ email: 'yash.chauhan@hytag.in' });
  if (!demoUser) {
    const passwordHash = await bcrypt.hash('HytagSafe123!', 10);
    demoUser = await User.create({
      name: 'Yash Chauhan',
      email: 'yash.chauhan@hytag.in',
      phone: '+91 98765 43210',
      passwordHash,
      role: 'GUARDIAN',
    });
    console.log('[Seed] Created demo user: yash.chauhan@hytag.in / HytagSafe123!');
  }

  let demoEvent = await Event.findOne({ organizerId: demoUser._id });
  if (!demoEvent) {
    demoEvent = await Event.create({
      name: 'Haridwar Kumbh Mela Safety',
      venue: 'Har Ki Pauri, Haridwar',
      organizerId: demoUser._id,
      landmarks: ['Main Gate', 'Help Desk', 'Police Booth', 'Food Court', 'Exit Gate'],
      active: true,
    });
    console.log('[Seed] Created demo event:', demoEvent.name);
  }

  const existingProfiles = await PersonProfile.countDocuments({ guardianId: demoUser._id });
  if (existingProfiles === 0) {
    const sampleData = [
      {
        category: 'Family',
        fullName: 'Aarav Chauhan',
        relationOrTag: 'Son • Age 8',
        age: 8,
        bloodGroupOrMedicalNotes: 'No known allergies',
        shareMedicalNotes: true,
        photoUrl: '/images/family-safety.jpg',
      },
      {
        category: 'Animals',
        fullName: 'Buddy',
        relationOrTag: 'Dog • Labrador',
        photoUrl: '/images/animal-safety.jpg',
      },
      {
        category: 'Vehicle',
        fullName: 'Honda City (UK 08 AB 4521)',
        relationOrTag: 'White Sedan',
        photoUrl: '/images/vehicle-safety.jpg',
      },
    ];

    const createdProfiles = [];
    for (const item of sampleData) {
      const { rawToken, qrTokenHash } = generateQrTokenPair();
      const profile = await PersonProfile.create({
        guardianId: demoUser._id,
        eventId: demoEvent._id,
        emergencyContactPhone: demoUser.phone,
        qrTokenHash,
        ...item,
      });
      createdProfiles.push(profile);
      console.log(`[Seed] Created profile "${profile.fullName}" -> /scan/${rawToken}`);
    }

    const firstProfile = createdProfiles[0];
    const emergencyCase = await EmergencyCase.create({
      personId: firstProfile._id,
      guardianId: demoUser._id,
      eventId: demoEvent._id,
      reportedByGuardian: false,
      description: 'Sample resolved scan alert at Haridwar Kumbh.',
      lastSeenLocation: 'Main Gate',
      status: 'RESOLVED',
      resolvedAt: new Date(),
    });

    const report = await LocationReport.create({
      personId: firstProfile._id,
      caseId: emergencyCase._id,
      coordinates: { lat: 29.9565, lng: 78.1707 },
      accuracyMeters: 25,
      landmarkFallback: 'Main Gate',
      finderNote: 'Waiting near Haridwar Main Gate Help Desk.',
      status: 'RESOLVED',
    });

    await Notification.create({
      recipientId: demoUser._id,
      personId: firstProfile._id,
      reportId: report._id,
      channel: 'SOCKET',
      message: `Sample alert: ${firstProfile.fullName} scanned near Main Gate.`,
      deliveryStatus: 'SENT',
    });
  }

  console.log('[Seed] Database seeding complete!');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});
