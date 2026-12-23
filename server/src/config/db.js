import mongoose from 'mongoose';
import env from './env.js';

export async function connectDatabase(uri = env.mongodbUri) {
  if (!uri) {
    throw new Error('[DB] MONGODB_URI is not configured.');
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log('[DB] Connected to MongoDB.');
  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('[DB] Disconnected from MongoDB.');
  }
}
