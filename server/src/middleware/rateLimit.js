import AppError from '../utils/AppError.js';

export function createRateLimiter({
  windowMs = 60_000,
  max = 30,
  message = 'Too many requests. Please try again shortly.',
  keyGenerator = (req) => req.ip || req.socket?.remoteAddress || 'unknown',
} = {}) {
  const hits = new Map();

  return (req, _res, next) => {
    const key = keyGenerator(req);
    const now = Date.now();
    const record = hits.get(key);

    if (!record || now > record.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= max) {
      return next(new AppError(message, 429, 'RATE_LIMITED'));
    }

    record.count += 1;
    return next();
  };
}

export default createRateLimiter;
