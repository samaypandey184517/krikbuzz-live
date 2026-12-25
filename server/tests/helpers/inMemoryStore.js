import http from 'node:http';
import crypto from 'node:crypto';
import createApp from '../../src/app.js';
import createGeminiClient from '../../src/config/gemini.js';
import { ALLOWED_BUCKETS } from '../../src/models/Prediction.js';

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

    find(query = {}) {
      const filtered =
        query._id && Array.isArray(query._id.$in)
          ? users.filter((u) => new Set(query._id.$in.map(String)).has(String(u._id))).map(cloneSafe)
          : users.map(cloneSafe);

      const makeChain = (items) => ({
        sort(spec = {}) {
          const dir = spec.createdAt === -1 ? -1 : 1;
          const sorted = [...items].sort((a, b) => (a.createdAt - b.createdAt) * dir);
          return makeChain(sorted);
        },
        limit(n) {
          return Promise.resolve(items.slice(0, n));
        },
        then(resolve, reject) {
          return Promise.resolve(items).then(resolve, reject);
        },
      });

      return makeChain(filtered);
    },

    async findByIdAndUpdate(id, update = {}) {
      const match = users.find((u) => String(u._id) === String(id));
      if (!match) return null;
      if (update.$inc) {
        for (const [key, delta] of Object.entries(update.$inc)) {
          match[key] = (Number(match[key]) || 0) + Number(delta);
        }
      }
      if (update.$set) {
        Object.assign(match, update.$set);
      }
      return cloneSafe(match);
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
        lastLoginAt: payload.lastLoginAt ?? null,
        loginCount: payload.loginCount ?? 0,
        createdAt: new Date(Date.now() + users.length),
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

  function attachSave(doc) {
    if (!doc) return null;
    if (!Object.prototype.hasOwnProperty.call(doc, 'save')) {
      Object.defineProperty(doc, 'save', {
        enumerable: false,
        configurable: true,
        value: async () => {
          const idx = matches.findIndex((m) => String(m._id) === String(doc._id));
          if (idx >= 0) {
            matches[idx] = { ...doc };
          }
          return doc;
        },
      });
    }
    return doc;
  }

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

    async findOne(query = {}) {
      const found = matches.find((m) => {
        if (query.slug !== undefined) return m.slug === query.slug;
        if (query._id !== undefined) return String(m._id) === String(query._id);
        return false;
      });
      return attachSave(found || null);
    },

    async findById(id) {
      const found = matches.find((m) => String(m._id) === String(id)) || null;
      return attachSave(found);
    },

    async create(payload) {
      const id = payload._id || createObjectId();
      const doc = structuredClone({
        _id: id,
        createdAt: new Date(),
        ...payload,
      });
      matches.push(doc);
      return attachSave(doc);
    },

    async updateOne(filter = {}, update = {}) {
      const found = matches.find((m) => {
        if (filter.slug !== undefined) return m.slug === filter.slug;
        if (filter._id !== undefined) return String(m._id) === String(filter._id);
        return false;
      });
      if (found) {
        Object.assign(found, structuredClone(update));
      }
      return { matchedCount: found ? 1 : 0 };
    },
  };
}

export function createInMemoryBallModel(seedBalls = []) {
  const balls = seedBalls.map((b) => ({
    _id: b._id || createObjectId(),
    createdAt: b.createdAt || new Date(),
    ...b,
  }));

  return {
    _items: balls,

    async create(payload) {
      const duplicate = balls.some(
        (b) => b.matchId === payload.matchId && b.seq === payload.seq
      );
      if (duplicate) {
        const err = new Error('Duplicate ball sequence');
        err.code = 11000;
        throw err;
      }

      const doc = structuredClone({
        _id: createObjectId(),
        createdAt: new Date(),
        ...payload,
      });
      balls.push(doc);
      return doc;
    },

    findOne(filter = {}) {
      const matching = balls.filter((b) => {
        if (filter.matchId !== undefined && b.matchId !== filter.matchId) return false;
        return true;
      });

      const query = {
        sort(spec = {}) {
          const dir = spec.seq === -1 ? -1 : 1;
          const sorted = [...matching].sort((a, b) => (a.seq - b.seq) * dir);
          return Promise.resolve(sorted[0] || null);
        },
        then(resolve, reject) {
          return Promise.resolve(matching[0] || null).then(resolve, reject);
        },
      };

      return query;
    },

    find(filter = {}) {
      const matching = balls.filter((b) => {
        if (filter.matchId !== undefined && b.matchId !== filter.matchId) return false;
        if (filter.seq && filter.seq.$gt !== undefined && !(b.seq > filter.seq.$gt)) {
          return false;
        }
        return true;
      });

      const makeChain = (items) => ({
        sort(spec = {}) {
          const dir = spec.seq === -1 ? -1 : 1;
          const sorted = [...items].sort((a, b) => (a.seq - b.seq) * dir);
          return makeChain(sorted);
        },
        limit(n) {
          return Promise.resolve(items.slice(0, n));
        },
        then(resolve, reject) {
          return Promise.resolve(items).then(resolve, reject);
        },
      });

      return makeChain(matching);
    },

    async findOneAndUpdate(filter = {}, update = {}) {
      const found = balls.find((b) => {
        if (filter.matchId !== undefined && b.matchId !== filter.matchId) return false;
        if (filter.seq !== undefined && b.seq !== filter.seq) return false;
        return true;
      });
      if (!found) return null;
      if (update.$set) {
        Object.assign(found, structuredClone(update.$set));
      }
      return { ...found };
    },

    async deleteMany(filter = {}) {
      let deletedCount = 0;
      for (let i = balls.length - 1; i >= 0; i -= 1) {
        const b = balls[i];
        const matchOk = filter.matchId === undefined || b.matchId === filter.matchId;
        const seqOk =
          !filter.seq ||
          filter.seq.$lte === undefined ||
          b.seq <= filter.seq.$lte;
        if (matchOk && seqOk) {
          balls.splice(i, 1);
          deletedCount += 1;
        }
      }
      return { deletedCount };
    },
  };
}

export function createInMemoryChatModel() {
  const messages = [];

  return {
    _items: messages,

    async create(payload) {
      const id = createObjectId();
      const doc = {
        _id: id,
        id,
        matchId: payload.matchId,
        userId: payload.userId,
        username: payload.username,
        role: payload.role === 'admin' ? 'admin' : 'fan',
        message: payload.message,
        text: payload.message,
        moderationStatus: payload.moderationStatus || 'approved',
        isDeleted: Boolean(payload.isDeleted),
        createdAt: payload.createdAt || new Date(Date.now() + messages.length),
      };
      messages.push(doc);
      return { ...doc };
    },

    find(filter = {}) {
      const filtered = messages.filter((m) => {
        if (filter.matchId !== undefined && m.matchId !== filter.matchId) return false;
        if (filter.isDeleted !== undefined && m.isDeleted !== filter.isDeleted) return false;
        return true;
      });

      const makeChain = (items) => ({
        sort(spec = {}) {
          const dir = spec.createdAt === -1 ? -1 : 1;
          const sorted = [...items].sort((a, b) => (a.createdAt - b.createdAt) * dir);
          return makeChain(sorted);
        },
        limit(n) {
          return Promise.resolve(items.slice(0, n).map((m) => ({ ...m })));
        },
        then(resolve, reject) {
          return Promise.resolve(items.map((m) => ({ ...m }))).then(resolve, reject);
        },
      });

      return makeChain(filtered);
    },
  };
}

export function createInMemoryAiInteractionModel() {
  const interactions = [];

  return {
    _items: interactions,

    async create(payload) {
      const id = createObjectId();
      const doc = {
        _id: id,
        id,
        ...structuredClone(payload),
        createdAt: new Date(),
      };
      interactions.push(doc);
      return { ...doc };
    },
  };
}

export function createInMemoryPredictionModel() {
  const predictions = [];

  return {
    _items: predictions,

    async findOne(query = {}) {
      const found = predictions.find((p) => {
        if (query.userId !== undefined && String(p.userId) !== String(query.userId)) return false;
        if (query.matchId !== undefined && p.matchId !== query.matchId) return false;
        if (query.matchCycle !== undefined && p.matchCycle !== query.matchCycle) return false;
        if (query.innings !== undefined && p.innings !== query.innings) return false;
        if (query.over !== undefined && p.over !== query.over) return false;
        return true;
      });
      return found ? { ...found } : null;
    },

    find(query = {}) {
      const filtered = predictions.filter((p) => {
        if (query.userId !== undefined && String(p.userId) !== String(query.userId)) return false;
        if (query.matchId !== undefined && p.matchId !== query.matchId) return false;
        if (query.matchCycle !== undefined && p.matchCycle !== query.matchCycle) return false;
        if (query.innings !== undefined && p.innings !== query.innings) return false;
        if (query.over !== undefined && p.over !== query.over) return false;
        if (query.status !== undefined && p.status !== query.status) return false;
        return true;
      });

      return {
        sort(spec = {}) {
          const dir = spec.createdAt === -1 ? -1 : 1;
          return Promise.resolve(
            [...filtered]
              .sort((a, b) => (a.createdAt - b.createdAt) * dir)
              .map((p) => ({ ...p }))
          );
        },
        then(resolve, reject) {
          return Promise.resolve(filtered.map((p) => ({ ...p }))).then(resolve, reject);
        },
      };
    },

    async create(payload) {
      if (!ALLOWED_BUCKETS.includes(payload.bucket)) {
        const valErr = new Error('Invalid bucket');
        valErr.name = 'ValidationError';
        throw valErr;
      }

      const duplicate = predictions.some(
        (p) =>
          String(p.userId) === String(payload.userId) &&
          p.matchId === payload.matchId &&
          p.matchCycle === (payload.matchCycle || 1) &&
          p.innings === payload.innings &&
          p.over === payload.over
      );

      if (duplicate) {
        const dup = new Error('Duplicate prediction');
        dup.code = 11000;
        throw dup;
      }

      const id = createObjectId();
      const doc = {
        _id: id,
        id,
        userId: payload.userId,
        matchId: payload.matchId,
        matchCycle: payload.matchCycle || 1,
        innings: payload.innings,
        over: payload.over,
        targetOver: payload.over,
        bucket: payload.bucket,
        actualRuns: null,
        actualBucket: null,
        isCorrect: false,
        pointsAwarded: 0,
        status: payload.status || 'pending',
        settledAt: null,
        createdAt: new Date(),
      };
      predictions.push(doc);
      return { ...doc };
    },

    async findOneAndUpdate(filter = {}, update = {}) {
      const found = predictions.find((p) => {
        if (filter._id !== undefined && String(p._id) !== String(filter._id)) return false;
        if (filter.status !== undefined && p.status !== filter.status) return false;
        return true;
      });
      if (!found) return null;

      if (update.$set) {
        Object.assign(found, update.$set);
      }
      return { ...found };
    },
  };
}

export async function startIsolatedServer({
  userModel = createInMemoryUserModel(),
  matchModel = createInMemoryMatchModel(),
  ballModel = createInMemoryBallModel(),
  predictionModel = createInMemoryPredictionModel(),
  chatModel = createInMemoryChatModel(),
  aiInteractionModel = createInMemoryAiInteractionModel(),
  geminiClient = null,
  onChatApproved = null,
  onSimulateStep = null,
  onBallSimulated = null,
  disableChatRateLimit = false,
  disableAiRateLimit = false,
  jwtSecret = TEST_JWT_SECRET,
} = {}) {
  const app = createApp({
    userModel,
    matchModel,
    ballModel,
    predictionModel,
    chatModel,
    aiInteractionModel,
    geminiClient: geminiClient || createGeminiClient({ apiKey: '' }),
    onChatApproved,
    onSimulateStep,
    onBallSimulated,
    getJwtSecret: () => jwtSecret,
    getJwtExpiresIn: () => '1h',
    disableRateLimit: true,
    disableChatRateLimit,
    disableAiRateLimit,
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  return {
    server,
    baseUrl: `http://127.0.0.1:${port}`,
    userModel,
    matchModel,
    ballModel,
    predictionModel,
    chatModel,
    aiInteractionModel,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
