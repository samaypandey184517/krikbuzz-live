import mongoose from 'mongoose';
import env from './env.js';
import User from '../models/User.js';
import Match from '../models/Match.js';
import Ball from '../models/Ball.js';
import Prediction from '../models/Prediction.js';
import Chat from '../models/Chat.js';
import AiInteraction from '../models/AiInteraction.js';

export async function connectDatabase(uri = env.mongodbUri) {
  if (!uri) {
    throw new Error('[DB] MONGODB_URI is not configured.');
  }

  await mongoose.connect(uri, {
    maxPoolSize: 20,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  console.log('[DB] Connected to MongoDB.');
  return mongoose.connection;
}

export async function ensureDatabaseIndexes(
  models = [User, Match, Ball, Prediction, Chat, AiInteraction]
) {
  await Promise.all(models.map((Model) => Model.createIndexes()));
  console.log(`[DB] Verified indexes for ${models.length} models.`);
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('[DB] Disconnected from MongoDB.');
  }
}
