import bcrypt from 'bcrypt';
import { pathToFileURL } from 'node:url';
import env, { validateEnv } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import User from '../models/User.js';
import { BCRYPT_SALT_ROUNDS } from '../services/authService.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function seedAdminAccount({
  userModel = User,
  adminName = env.adminName,
  adminEmail = env.adminEmail,
  adminPassword = env.adminPassword,
  saltRounds = BCRYPT_SALT_ROUNDS,
} = {}) {
  const name = String(adminName || '').trim();
  const email = String(adminEmail || '').trim().toLowerCase();
  const password = String(adminPassword || '');

  if (!name || name.length < 2) {
    throw new Error('ADMIN_NAME must be at least 2 characters.');
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    throw new Error('ADMIN_EMAIL must be a valid email address.');
  }
  if (!password || password.length < 8 || password.startsWith('replace-with-')) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters and not a placeholder.');
  }

  const existing = await userModel.findOne({ email });
  if (existing) {
    if (existing.role === 'admin') {
      return { created: false, reason: 'already_exists', email };
    }
    throw new Error('An account with ADMIN_EMAIL already exists with a non-admin role.');
  }

  const passwordHash = await bcrypt.hash(password, saltRounds);
  const adminUser = await userModel.create({
    name,
    email,
    passwordHash,
    role: 'admin',
  });

  return {
    created: true,
    id: String(adminUser.id || adminUser._id),
    email: adminUser.email,
    role: adminUser.role,
  };
}

async function runCli() {
  validateEnv({ requireDb: true, requireJwt: false });
  await connectDatabase();

  try {
    const result = await seedAdminAccount();
    if (result.created) {
      console.log(`[Seed] Admin account created for ${result.email} (role: ${result.role}).`);
    } else {
      console.log(`[Seed] Admin account already exists for ${result.email}; skipping.`);
    }
  } finally {
    await disconnectDatabase();
  }
}

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution) {
  runCli().catch((error) => {
    console.error('[Seed] Failed to seed admin account:', error.message);
    process.exit(1);
  });
}
