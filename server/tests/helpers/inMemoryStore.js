import http from 'node:http';
import crypto from 'node:crypto';
import createApp from '../../src/app.js';

export const TEST_JWT_SECRET = 'krikbuzz-test-secret-key-at-least-32-chars';

export function createObjectId() {
  return crypto.randomBytes(12).toString('hex');
}

export function createInMemoryUserModel() {
  const users = [];

  function cloneSafe(doc) {
    const copy = { ...doc };
    delete copy.passwordHash;
    return copy;
  }

  return {
    _items: users,

    findOne(query = {}) {
      const match = users.find((u) => {
        if (query.email !== undefined) return u.email === query.email;
        if (query._id !== undefined) return u._id === query._id;
        return false;
      });

      const result = match ? cloneSafe(match) : null;
      const promise = Promise.resolve(result);
      promise.select = async (fields) => {
        if (!match) return null;
        if (String(fields).includes('+passwordHash')) {
          return { ...match };
        }
        return cloneSafe(match);
      };
      return promise;
    },

    async findById(id) {
      const match = users.find((u) => String(u._id) === String(id));
      return match ? cloneSafe(match) : null;
    },

    async create(payload) {
      const normalizedEmail = String(payload.email || '').trim().toLowerCase();
      if (users.some((u) => u.email === normalizedEmail)) {
        const dup = new Error('Duplicate email');
        dup.code = 11000;
        dup.keyPattern = { email: 1 };
        throw dup;
      }

      const id = createObjectId();
      const doc = {
        _id: id,
        id,
        name: payload.name,
        email: normalizedEmail,
        passwordHash: payload.passwordHash,
        role: payload.role || 'fan',
        totalPoints: payload.totalPoints ?? 0,
        exactPredictions: payload.exactPredictions ?? 0,
        predictionsCount: payload.predictionsCount ?? 0,
        currentStreak: payload.currentStreak ?? 0,
        createdAt: new Date(),
      };
      users.push(doc);
      return cloneSafe(doc);
    },
  };
}

export function createInMemoryMatchModel(seedMatches = []) {
  const matches = seedMatches.map((m) => ({
    _id: m._id || createObjectId(),
    createdAt: m.createdAt || new Date(),
    ...m,
  }));

  return {
    _items: matches,

    find(filter = {}) {
      const filtered = matches.filter((m) => {
        if (filter.status && m.status !== filter.status) return false;
        return true;
      });

      return {
        async sort() {
          return [...filtered].sort((a, b) => b.createdAt - a.createdAt);
        },
      };
    },

    async findById(id) {
      return matches.find((m) => String(m._id) === String(id)) || null;
    },
  };
}

export async function startIsolatedServer({
  userModel = createInMemoryUserModel(),
  matchModel = createInMemoryMatchModel(),
  jwtSecret = TEST_JWT_SECRET,
} = {}) {
  const app = createApp({
    userModel,
    matchModel,
    getJwtSecret: () => jwtSecret,
    getJwtExpiresIn: () => '1h',
    disableRateLimit: true,
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  return {
    server,
    baseUrl: `http://127.0.0.1:${port}`,
    userModel,
    matchModel,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
