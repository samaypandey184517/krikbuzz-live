import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { seedAdminAccount } from '../src/scripts/seedAdmin.js';
import {
  createInMemoryUserModel,
  startIsolatedServer,
} from './helpers/inMemoryStore.js';

test('Authentication & RBAC suite', async (t) => {
  const ctx = await startIsolatedServer();
  t.after(async () => {
    await ctx.close();
  });

  const fanEmail = 'rahul.sharma@example.com';
  const fanPassword = 'StrongPassword123!';
  let fanToken = '';

  await t.test('POST /api/auth/signup registers fan, hashes password, and ignores admin role', async () => {
    const res = await fetch(`${ctx.baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Rahul Sharma',
        email: '  RAHUL.SHARMA@Example.com ',
        password: fanPassword,
        role: 'admin',
        totalPoints: 9999,
      }),
    });

    const body = await res.json();
    assert.equal(res.status, 201);
    assert.ok(body.token);
    assert.equal(body.user.email, fanEmail);
    assert.equal(body.user.role, 'fan');
    assert.equal(body.user.totalPoints, 0);
    assert.equal(body.user.passwordHash, undefined);

    const stored = ctx.userModel._items.find((u) => u.email === fanEmail);
    assert.ok(stored.passwordHash);
    assert.notEqual(stored.passwordHash, fanPassword);
    assert.equal(await bcrypt.compare(fanPassword, stored.passwordHash), true);

    fanToken = body.token;
  });

  await t.test('POST /api/auth/signup rejects duplicate email with 409', async () => {
    const res = await fetch(`${ctx.baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Duplicate User',
        email: fanEmail,
        password: fanPassword,
      }),
    });
    const body = await res.json();
    assert.equal(res.status, 409);
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'EMAIL_EXISTS');
  });

  await t.test('POST /api/auth/signup rejects invalid email and missing fields with 400', async () => {
    const badEmailRes = await fetch(`${ctx.baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Rahul',
        email: 'invalid-email',
        password: fanPassword,
      }),
    });
    assert.equal(badEmailRes.status, 400);

    const missingRes = await fetch(`${ctx.baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'x@example.com' }),
    });
    assert.equal(missingRes.status, 400);
  });

  await t.test('POST /api/auth/login succeeds with valid credentials and rejects wrong password', async () => {
    const badRes = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: fanEmail,
        password: 'WrongPassword123',
      }),
    });
    assert.equal(badRes.status, 401);

    const okRes = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: fanEmail,
        password: fanPassword,
      }),
    });
    const okBody = await okRes.json();
    assert.equal(okRes.status, 200);
    assert.ok(okBody.token);
    assert.equal(okBody.user.email, fanEmail);
    assert.equal(okBody.user.passwordHash, undefined);
  });

  await t.test('GET /api/auth/me requires valid JWT and returns safe user profile', async () => {
    const noAuth = await fetch(`${ctx.baseUrl}/api/auth/me`);
    assert.equal(noAuth.status, 401);

    const badJwt = await fetch(`${ctx.baseUrl}/api/auth/me`, {
      headers: { Authorization: 'Bearer not-a-real-jwt' },
    });
    assert.equal(badJwt.status, 401);

    const okRes = await fetch(`${ctx.baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${fanToken}` },
    });
    const okBody = await okRes.json();
    assert.equal(okRes.status, 200);
    assert.equal(okBody.user.email, fanEmail);
    assert.equal(okBody.user.passwordHash, undefined);
  });

  await t.test('RBAC blocks fan from admin route and allows seeded admin', async () => {
    const fanAdminRes = await fetch(`${ctx.baseUrl}/api/auth/admin-check`, {
      headers: { Authorization: `Bearer ${fanToken}` },
    });
    const fanAdminBody = await fanAdminRes.json();
    assert.equal(fanAdminRes.status, 403);
    assert.equal(fanAdminBody.error.code, 'FORBIDDEN');

    const adminEmail = 'admin.seed@example.com';
    const adminPassword = 'AdminStrongPassword!99';

    const firstSeed = await seedAdminAccount({
      userModel: ctx.userModel,
      adminName: 'Match Admin',
      adminEmail,
      adminPassword,
    });
    assert.equal(firstSeed.created, true);
    assert.equal(firstSeed.role, 'admin');

    // Duplicate seed is safely skipped
    const secondSeed = await seedAdminAccount({
      userModel: ctx.userModel,
      adminName: 'Match Admin',
      adminEmail,
      adminPassword,
    });
    assert.equal(secondSeed.created, false);
    assert.equal(secondSeed.reason, 'already_exists');

    const loginRes = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminEmail, password: adminPassword }),
    });
    const loginBody = await loginRes.json();
    assert.equal(loginRes.status, 200);
    assert.equal(loginBody.user.role, 'admin');

    const adminRes = await fetch(`${ctx.baseUrl}/api/auth/admin-check`, {
      headers: { Authorization: `Bearer ${loginBody.token}` },
    });
    const adminBody = await adminRes.json();
    assert.equal(adminRes.status, 200);
    assert.equal(adminBody.data.authorized, true);
    assert.equal(adminBody.data.role, 'admin');

    // Registered users endpoint: blocks unauthenticated & fan, allows admin without passwordHash
    const unauthUsers = await fetch(`${ctx.baseUrl}/api/auth/users`);
    assert.equal(unauthUsers.status, 401);

    const fanUsers = await fetch(`${ctx.baseUrl}/api/auth/users`, {
      headers: { Authorization: `Bearer ${fanToken}` },
    });
    assert.equal(fanUsers.status, 403);

    const adminUsersRes = await fetch(`${ctx.baseUrl}/api/auth/users`, {
      headers: { Authorization: `Bearer ${loginBody.token}` },
    });
    const adminUsersBody = await adminUsersRes.json();
    assert.equal(adminUsersRes.status, 200);
    assert.ok(adminUsersBody.data.users.length >= 2);
    const fanRecord = adminUsersBody.data.users.find((u) => u.email === fanEmail);
    assert.ok(fanRecord);
    assert.equal(fanRecord.passwordHash, undefined);
    assert.ok(fanRecord.loginCount >= 2);
    assert.ok(fanRecord.lastLoginAt);
  });

  await t.test('seedAdminAccount rejects placeholder password', async () => {
    const isolatedUsers = createInMemoryUserModel();
    await assert.rejects(
      () =>
        seedAdminAccount({
          userModel: isolatedUsers,
          adminName: 'Admin',
          adminEmail: 'admin@example.com',
          adminPassword: 'replace-with-strong-admin-password',
        }),
      /placeholder/
    );
  });
});
