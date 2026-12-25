import dotenv from 'dotenv';

dotenv.config();

const PLACEHOLDER_PREFIX = 'replace-with-';
export const MIN_JWT_SECRET_LENGTH = 32;

export function getAllowedOrigins(rawUrl) {
  const value =
    rawUrl ||
    process.env.FRONTEND_URL ||
    process.env.CLIENT_URL ||
    process.env.CLIENT_ORIGIN ||
    'http://localhost:5173';

  return String(value)
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  clientUrl:
    process.env.FRONTEND_URL ||
    process.env.CLIENT_URL ||
    process.env.CLIENT_ORIGIN ||
    'http://localhost:5173',
  simulatorIntervalMs: Math.max(500, Number(process.env.SIMULATOR_INTERVAL_MS) || 3000),
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminName: process.env.ADMIN_NAME || '',
  adminEmail: process.env.ADMIN_EMAIL || '',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  aiTimeoutMs: Math.max(1000, Number(process.env.AI_TIMEOUT_MS) || 15000),
};

export function validateEnv({
  requireDb = true,
  requireJwt = true,
  source = process.env,
} = {}) {
  const errors = [];
  const mongodbUri = String(source.MONGODB_URI || '').trim();
  const jwtSecret = String(source.JWT_SECRET || '').trim();

  if (requireDb) {
    if (!mongodbUri) {
      errors.push('MONGODB_URI is required.');
    } else if (!/^mongodb(\+srv)?:\/\//.test(mongodbUri)) {
      errors.push('MONGODB_URI must start with mongodb:// or mongodb+srv://.');
    }
  }

  if (requireJwt) {
    if (!jwtSecret) {
      errors.push('JWT_SECRET is required.');
    } else if (jwtSecret.startsWith(PLACEHOLDER_PREFIX)) {
      errors.push('JWT_SECRET must not use the example placeholder value.');
    } else if (jwtSecret.length < MIN_JWT_SECRET_LENGTH) {
      errors.push(`JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters long.`);
    }
  }

  if (errors.length > 0) {
    const error = new Error(`Environment validation failed: ${errors.join(' ')}`);
    error.code = 'ENV_VALIDATION_ERROR';
    throw error;
  }

  return true;
}

export default env;
