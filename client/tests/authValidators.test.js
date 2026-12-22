import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MIN_PASSWORD_LENGTH,
  validateLoginForm,
  validateSignupForm,
} from '../src/utils/authValidators.js';

test('validateLoginForm rejects empty submission', () => {
  const errors = validateLoginForm({ email: '', password: '' });
  assert.ok(errors.email);
  assert.ok(errors.password);
});

test('validateLoginForm rejects invalid email format', () => {
  const errors = validateLoginForm({ email: 'not-an-email', password: 'secret' });
  assert.ok(errors.email);
  assert.equal(errors.password, undefined);
});

test('validateLoginForm accepts valid email and non-empty password', () => {
  const errors = validateLoginForm({ email: 'fan@example.com', password: 'password123' });
  assert.deepEqual(errors, {});
});

test('validateSignupForm rejects empty submission', () => {
  const errors = validateSignupForm({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  assert.ok(errors.name);
  assert.ok(errors.email);
  assert.ok(errors.password);
  assert.ok(errors.confirmPassword);
});

test('validateSignupForm enforces minimum password length and password match', () => {
  const shortPass = validateSignupForm({
    name: 'Rahul Sharma',
    email: 'rahul@example.com',
    password: '123',
    confirmPassword: '123',
  });
  assert.ok(shortPass.password.includes(String(MIN_PASSWORD_LENGTH)));

  const mismatch = validateSignupForm({
    name: 'Rahul Sharma',
    email: 'rahul@example.com',
    password: 'Password123',
    confirmPassword: 'Password456',
  });
  assert.equal(mismatch.password, undefined);
  assert.equal(mismatch.confirmPassword, 'Passwords do not match.');
});

test('validateSignupForm accepts valid signup input', () => {
  const errors = validateSignupForm({
    name: 'Rahul Sharma',
    email: 'rahul@example.com',
    password: 'Password123',
    confirmPassword: 'Password123',
  });
  assert.deepEqual(errors, {});
});
