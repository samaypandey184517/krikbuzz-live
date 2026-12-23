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

    const user = formatSafeUser(userDoc);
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

  return { signup, login, getMe, signToken };
}

export default createAuthService;
