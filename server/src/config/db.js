import mongoose from 'mongoose';
import env from './env.js';

export async function connectDatabase() {
  if (!env.mongodbUri) {
    console.warn(
      '[DB] MONGODB_URI is not set. Starting server without a database connection.'
    );
    return false;
  }

  try {
    await mongoose.connect(env.mongodbUri);
    console.log('[DB] Connected to MongoDB.');
    return true;
  } catch (error) {
    console.error('[DB] MongoDB connection failed:', error.message);
    return false;
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('[DB] Disconnected from MongoDB.');
  }
}
