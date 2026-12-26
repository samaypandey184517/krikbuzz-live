import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Match from '../src/models/Match.js';
import Ball from '../src/models/Ball.js';
import Prediction from '../src/models/Prediction.js';
import Chat from '../src/models/Chat.js';
import { getAllowedOrigins, validateEnv } from '../src/config/env.js';

test('User model enforces required fields, valid email, and hides passwordHash in JSON', async () => {
  const invalid = new User({ name: 'A', email: 'bad-email' });
  let validation = null;
  try {
    await invalid.validate();
  } catch (err) {
    validation = err;
  }
  assert.ok(validation?.errors?.name);
  assert.ok(validation?.errors?.email);
  assert.ok(validation?.errors?.passwordHash);

  const valid = new User({
    name: 'Rahul Sharma',
    email: 'RAHUL@EXAMPLE.COM',
    passwordHash: 'hashed-value',
    role: 'fan',
  });
  await valid.validate();
  assert.equal(valid.email, 'rahul@example.com');

  const json = valid.toJSON();
  assert.equal(json.passwordHash, undefined);
  assert.equal(json.email, 'rahul@example.com');
  assert.ok(json.id);

  const uniqueEmailIndex = User.schema.indexes().find(([fields]) => fields.email === 1);
  assert.equal(uniqueEmailIndex?.[1]?.unique, true);
});

test('Match model validates required fields and status/format enums', async () => {
  const invalid = new Match({ title: 'Test', venue: 'Mumbai', format: 'INVALID' });
  let err = null;
  try {
    await invalid.validate();
  } catch (validationErr) {
    err = validationErr;
  }
  assert.ok(err?.errors?.format);
  assert.ok(err?.errors?.['teams.home']);

  const valid = new Match({
    title: 'India vs Australia — 1st T20I',
    format: 'T20',
    totalOvers: 20,
    venue: 'Wankhede Stadium, Mumbai',
    teams: {
      home: { name: 'India', shortName: 'ind' },
      away: { name: 'Australia', shortName: 'aus' },
    },
  });
  await valid.validate();
  assert.equal(valid.teams.home.shortName, 'IND');
});

test('Ball model defines unique { matchId, seq } index and validates delivery fields', async () => {
  const invalid = new Ball({ seq: 0 });
  let err = null;
  try {
    await invalid.validate();
  } catch (validationErr) {
    err = validationErr;
  }
  assert.ok(err?.errors?.matchId);
  assert.ok(err?.errors?.seq);

  const valid = new Ball({
    matchId: new mongoose.Types.ObjectId(),
    seq: 1,
    innings: 1,
    overNumber: 0,
    ballInOver: 1,
    displayOver: '0.1',
    batter: 'R. Sharma',
    nonStriker: 'S. Gill',
    bowler: 'M. Starc',
    runsBat: 4,
    totalRuns: 4,
    isLegalDelivery: true,
    isBoundary: true,
    commentary: 'Driven through covers for four.',
  });
  await valid.validate();

  const seqIndex = Ball.schema
    .indexes()
    .find(([fields]) => fields.matchId === 1 && fields.seq === 1);
  assert.equal(seqIndex?.[1]?.unique, true);
});

test('Prediction model enforces valid bucket and unique over prediction index', async () => {
  const invalid = new Prediction({
    userId: new mongoose.Types.ObjectId(),
    matchId: 'demo',
    matchCycle: 1,
    innings: 1,
    over: 1,
    bucket: '100+',
  });
  let err = null;
  try {
    await invalid.validate();
  } catch (validationErr) {
    err = validationErr;
  }
  assert.ok(err?.errors?.bucket);

  const valid = new Prediction({
    userId: new mongoose.Types.ObjectId(),
    matchId: 'demo',
    matchCycle: 1,
    innings: 1,
    over: 2,
    bucket: '6-10',
  });
  await valid.validate();

  const uniquePredIndex = Prediction.schema
    .indexes()
    .find(
      ([fields]) =>
        fields.userId === 1 &&
        fields.matchId === 1 &&
        fields.matchCycle === 1 &&
        fields.innings === 1 &&
        fields.over === 1
    );
  assert.equal(uniquePredIndex?.[1]?.unique, true);
});

test('Chat model validates non-empty message up to 300 chars', async () => {
  const tooLong = new Chat({
    matchId: new mongoose.Types.ObjectId(),
    userId: new mongoose.Types.ObjectId(),
    username: 'Fan',
    message: 'a'.repeat(301),
  });
  let err = null;
  try {
    await tooLong.validate();
  } catch (validationErr) {
    err = validationErr;
  }
  assert.ok(err?.errors?.message);
});

test('validateEnv rejects missing, placeholder, or weak secrets and accepts valid config', () => {
  assert.throws(
    () =>
      validateEnv({
        source: {
          MONGODB_URI: 'mongodb+srv://u:p@cluster.mongodb.net/db',
          JWT_SECRET: 'replace-with-a-strong-random-secret',
        },
      }),
    /placeholder/
  );

  assert.throws(
    () =>
      validateEnv({
        source: {
          MONGODB_URI: 'http://invalid',
          JWT_SECRET: 'short',
        },
      }),
    /MONGODB_URI.*JWT_SECRET/
  );

  assert.equal(
    validateEnv({
      source: {
        MONGODB_URI: 'mongodb+srv://u:p@cluster.mongodb.net/krikbuzz_live',
        JWT_SECRET: 'a-very-strong-random-secret-key-over-32-chars',
      },
    }),
    true
  );

  assert.deepEqual(
    getAllowedOrigins('https://krikbuzz-live.vercel.app/, http://localhost:5173/'),
    ['https://krikbuzz-live.vercel.app', 'http://localhost:5173']
  );
});
