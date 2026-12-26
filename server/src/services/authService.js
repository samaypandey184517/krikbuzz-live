import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import env from '../config/env.js';
import AppError from '../utils/AppError.js';

export const BCRYPT_SALT_ROUNDS = 10;

export function formatSafeUser(userDoc) {
  if (!userDoc) return null;
  const id = String(userDoc.id || userDoc._id);

  return {
    id,
    name: userDoc.name,
    email: userDoc.email,
    role: userDoc.role,
    totalPoints: userDoc.totalPoints ?? 0,
    exactPredictions: userDoc.exactPredictions ?? 0,
    predictionsCount: userDoc.predictionsCount ?? 0,
    currentStreak: userDoc.currentStreak ?? 0,
    lastLoginAt: userDoc.lastLoginAt || null,
    loginCount: userDoc.loginCount ?? 0,
    createdAt: userDoc.createdAt || null,
  };
}

export function createAuthService({
  userModel = User,
  getJwtSecret = () => env.jwtSecret,
  getJwtExpiresIn = () => env.jwtExpiresIn,
  saltRounds = BCRYPT_SALT_ROUNDS,
} = {}) {
  function signToken(safeUser) {
    const secret = getJwtSecret();
    if (!secret) {
      throw new AppError('JWT secret is not configured.', 500, 'INTERNAL_ERROR');
    }

    return jwt.sign(
      { sub: safeUser.id, role: safeUser.role },
      secret,
      { expiresIn: getJwtExpiresIn() }
    );
  }

  async function signup({ name, email, password }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const existing = await userModel.findOne({ email: normalizedEmail });

    if (existing) {
      throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Role is explicitly locked to 'fan' — never trust client-supplied roles.
    const createdUser = await userModel.create({
      name: String(name || '').trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'fan',
      lastLoginAt: new Date(),
      loginCount: 1,
    });

    const user = formatSafeUser(createdUser);
    const token = signToken(user);

    return { token, user };
  }

  async function login({ email, password }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const query = userModel.findOne({ email: normalizedEmail });
    const userDoc = typeof query?.select === 'function' ? await query.select('+passwordHash') : await query;

    if (!userDoc || !userDoc.passwordHash) {
      throw new AppError('Invalid email or password.', 401, 'UNAUTHORIZED');
    }

    const passwordMatches = await bcrypt.compare(password, userDoc.passwordHash);
    if (!passwordMatches) {
      throw new AppError('Invalid email or password.', 401, 'UNAUTHORIZED');
    }

    let updatedDoc = userDoc;
    if (typeof userModel.findByIdAndUpdate === 'function') {
      const updated = await userModel.findByIdAndUpdate(
        userDoc._id || userDoc.id,
        {
          $set: { lastLoginAt: new Date() },
          $inc: { loginCount: 1 },
        },
        { returnDocument: 'after' }
      );
      if (updated) updatedDoc = updated;
    }

    const user = formatSafeUser(updatedDoc);
    const token = signToken(user);

    return { token, user };
  }

  async function getMe(userId) {
    const userDoc = await userModel.findById(userId);
    if (!userDoc) {
      throw new AppError('User account not found.', 404, 'NOT_FOUND');
    }
    return formatSafeUser(userDoc);
  }

  async function listUsers({ limit = 100 } = {}) {
    const safeLimit = Math.min(Math.max(1, Number(limit) || 100), 250);
    const query = userModel.find({});
    let docs;
    if (typeof query?.sort === 'function') {
      const sorted = query.sort({ createdAt: -1 });
      docs = typeof sorted?.limit === 'function' ? await sorted.limit(safeLimit) : await sorted;
    } else {
      docs = await query;
    }
    const list = Array.isArray(docs) ? docs : [];
    return list.slice(0, safeLimit).map(formatSafeUser);
  }

  return { signup, login, getMe, listUsers, signToken };
}

export default createAuthService;
