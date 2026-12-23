import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInMemoryMatchModel,
  createObjectId,
  startIsolatedServer,
} from './helpers/inMemoryStore.js';

test('GET /api/matches handles empty collection cleanly', async () => {
  const ctx = await startIsolatedServer();
  try {
    const res = await fetch(`${ctx.baseUrl}/api/matches`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.deepEqual(body.data.matches, []);
  } finally {
    await ctx.close();
  }
});

test('Matches endpoints return stored matches, filter by status, and validate errors', async () => {
  const liveMatchId = createObjectId();
  const upcomingMatchId = createObjectId();

  const matchModel = createInMemoryMatchModel([
    {
      _id: liveMatchId,
      title: 'India vs Australia — 1st T20I',
      format: 'T20',
      totalOvers: 20,
      venue: 'Wankhede Stadium, Mumbai',
      status: 'live',
      latestSeq: 12,
      currentInnings: 1,
      teams: {
        home: { name: 'India', shortName: 'IND' },
        away: { name: 'Australia', shortName: 'AUS' },
      },
      innings: [
        {
          inningsNumber: 1,
          battingTeam: 'IND',
          bowlingTeam: 'AUS',
          runs: 48,
          wickets: 1,
          legalBalls: 30,
        },
      ],
    },
    {
      _id: upcomingMatchId,
      title: 'England vs South Africa — 2nd ODI',
      format: 'ODI',
      totalOvers: 50,
      venue: "Lord's, London",
      status: 'scheduled',
      latestSeq: 0,
      currentInnings: 1,
      teams: {
        home: { name: 'England', shortName: 'ENG' },
        away: { name: 'South Africa', shortName: 'SA' },
      },
      innings: [],
    },
  ]);

  const ctx = await startIsolatedServer({ matchModel });
  try {
    const allRes = await fetch(`${ctx.baseUrl}/api/matches`);
    const allBody = await allRes.json();
    assert.equal(allRes.status, 200);
    assert.equal(allBody.data.matches.length, 2);

    const liveRes = await fetch(`${ctx.baseUrl}/api/matches?status=live`);
    const liveBody = await liveRes.json();
    assert.equal(liveRes.status, 200);
    assert.equal(liveBody.data.matches.length, 1);
    assert.equal(liveBody.data.matches[0].scoreboardSummary.overs, '5.0');

    const badFilter = await fetch(`${ctx.baseUrl}/api/matches?status=bogus`);
    assert.equal(badFilter.status, 400);

    const badId = await fetch(`${ctx.baseUrl}/api/matches/not-an-object-id`);
    assert.equal(badId.status, 400);

    const missingId = await fetch(`${ctx.baseUrl}/api/matches/${createObjectId()}`);
    assert.equal(missingId.status, 404);

    const singleRes = await fetch(`${ctx.baseUrl}/api/matches/${liveMatchId}`);
    const singleBody = await singleRes.json();
    assert.equal(singleRes.status, 200);
    assert.equal(singleBody.data.match.title, 'India vs Australia — 1st T20I');

    const malformedJsonRes = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"badJson": ',
    });
    assert.equal(malformedJsonRes.status, 400);
  } finally {
    await ctx.close();
  }
});
