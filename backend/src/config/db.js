const mongoose = require('mongoose');

async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hytag';
  mongoose.set('strictQuery', true);
  await mongoose.connect(mongoUri);
  console.log(`[DB] Connected to MongoDB: ${mongoose.connection.name}`);

  // Ensure all Mongoose collections and indexes (including TTL & unique indexes) exist immediately
  const models = [
    require('../models/User'),
    require('../models/PersonProfile'),
    require('../models/EmergencyCase'),
    require('../models/LocationReport'),
    require('../models/Notification'),
    require('../models/Event'),
  ];
  await Promise.all(models.map((Model) => Model.init()));
  console.log('[DB] All 6 HYTAG schemas & indexes initialized.');
}

module.exports = { connectDB };
