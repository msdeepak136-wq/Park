const mongoose = require('mongoose');

const DEFAULT_URI = 'mongodb://127.0.0.1:27017/parkease';

// Connects to MongoDB. The database name "parkease" comes from the URI.
async function connectDB() {
  const uri = process.env.MONGO_URI || DEFAULT_URI;
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    // Exit so Docker (restart policy) or the developer notices and retries.
    process.exit(1);
  }
}

module.exports = connectDB;
