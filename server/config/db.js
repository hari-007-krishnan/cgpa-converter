/**
 * Database Configuration Module
 * Establishes a connection to MongoDB using Mongoose with automated retry logic.
 */

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer = null;

const connectDB = async () => {
  const connUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cgpa_analyzer';

  try {
    // Attempt local MongoDB connection (with a short timeout to fail fast if not installed)
    await mongoose.connect(connUri, {
      serverSelectionTimeoutMS: 2000,
    });
    console.log(`[Database] MongoDB connected successfully to local host: ${connUri}`);
  } catch (error) {
    console.log(`[Database Warning] Local MongoDB connection failed: ${error.message}`);
    console.log(`[Database] Starting automatic in-memory MongoDB fallback server...`);
    try {
      mongoServer = await MongoMemoryServer.create();
      const inMemoryUri = mongoServer.getUri();
      await mongoose.connect(inMemoryUri);
      console.log(`[Database] In-memory MongoDB connected successfully: ${inMemoryUri}`);
    } catch (memError) {
      console.error(`[Database Error] In-memory MongoDB initialization failed: ${memError.message}`);
      process.exit(1);
    }
  }
};


module.exports = connectDB;
