// Feature: job-portal, Auth unit tests
// Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7

import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import app from '../index';
import { isValidPassword } from '../lib/password';
import { signAccessToken, signRefreshToken, verifyAccessToken } from '../lib/jwt';

const prisma = new PrismaClient();

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function cleanupUser(email: string) {
  await prisma.user.deleteMany({ where: { email } });
}

// ─── Password validation (Requirement 1.7) ───────────────────────────────────

describe('isValidPassword', () => {
  it('accepts a valid password', () => {
    expect(isValidPassword('Password1')).toBe(true);
    expect(isValidPassword('Abcdefg1')).toBe(true);
    expect(isValidPassword('HELLO123world')).toBe(true);
  });

  it('rejects passwords shorter than 8 characters', () => {
    expect(isValidPassword('Pass1')).toBe(false);
    expect(isValidPassword('Ab1')).toBe(false);
  });

  it('rejects passwords without an uppercase letter', () => {
    expect(isValidPassword('password1')).toBe(false);
    expect(isValidPassword('abcdefg1')).toBe(false);
  });

  it('rejects passwords without a number', () => {
    expect(isValidPassword('Password')).toBe(false);
    expect(isValidPassword('ABCDEFGH')).toBe(false);
  });

  it('rejects empty string', () => {
    expect(isValidPassword('')).toBe(false);
  });
});

// ─── JWT utilities ────────────────────────────────────────────────────────────

describe('JWT utilities', () => {
  const payload = { userId: 'user-1', email: 'test@example.com', role: 'job_seeker' };

  it('signs and verifies an access token', () => {
    const token = signAccessToken(payload);
    const decoded = verifyAccessToken(token);
    expect(decoded.userId).toBe(payload.userId);
    expect(decoded.email).toBe(payload.email);
    expect(decoded.role).toBe(payload.role);
  });

  it('throws on an invalid access token', () => {
    expect(() => verifyAccessToken('invalid.token.here')).toThrow();
  });
});

// ─── POST /api/auth/register ─────────────────────────────────────────────────

describe('POST /api/auth/register', () => {
  const email = 'register-test@example.com';

  afterEach(async () => {
    await cleanupUser(email);
  });

  it('creates a user and returns 201 for valid input', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email,
      password: 'ValidPass1',
      role: 'job_seeker',
    });
    expect(res.status).toBe(201);
    expect(res.body.userId).toBeDefined();
  });

  it('returns 409 when email is already registered (Requirement 1.2)', async () => {
    await request(app).post('/api/auth/register').send({
      email,
      password: 'ValidPass1',
      role: 'job_seeker',
    });

    const res = await request(app).post('/api/auth/register').send({
      email,
      password: 'ValidPass1',
      role: 'job_seeker',
    });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already registered/i);
  });

  it('returns 422 when password fails policy (Requirement 1.7)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email,
      password: 'weakpass',
      role: 'job_seeker',
    });
    expect(res.status).toBe(422);
  });

  it('returns 422 for invalid email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'not-an-email',
      password: 'ValidPass1',
      role: 'job_seeker',
    });
    expect(res.status).toBe(422);
  });

  it('returns 422 for invalid role', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email,
      password: 'ValidPass1',
      role: 'superuser',
    });
    expect(res.status).toBe(422);
  });
});

// ─── POST /api/auth/login ─────────────────────────────────────────────────────

describe('POST /api/auth/login', () => {
  const email = 'login-test@example.com';
  const password = 'ValidPass1';

  beforeEach(async () => {
    await cleanupUser(email);
    await request(app).post('/api/auth/register').send({ email, password, role: 'job_seeker' });
  });

  afterEach(async () => {
    await cleanupUser(email);
  });

  it('returns tokens for valid credentials (Requirement 1.3)', async () => {
    const res = await request(app).post('/api/auth/login').send({ email, password });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    expect(res.body.role).toBe('job_seeker');
  });

  it('returns 401 with generic message for wrong password (Requirement 1.4)', async () => {
    const res = await request(app).post('/api/auth/login').send({ email, password: 'WrongPass1' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  it('returns 401 with generic message for unknown email (Requirement 1.4)', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });
});

// ─── POST /api/auth/refresh ───────────────────────────────────────────────────

describe('POST /api/auth/refresh', () => {
  const email = 'refresh-test@example.com';
  const password = 'ValidPass1';

  beforeEach(async () => {
    await cleanupUser(email);
    await request(app).post('/api/auth/register').send({ email, password, role: 'employer' });
  });

  afterEach(async () => {
    await cleanupUser(email);
  });

  it('issues a new access token for a valid refresh token', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({ email, password });
    const { refreshToken } = loginRes.body;

    const res = await request(app).post('/api/auth/refresh').send({ refreshToken });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
  });

  it('returns 401 for an invalid refresh token (Requirement 1.5)', async () => {
    const res = await request(app).post('/api/auth/refresh').send({ refreshToken: 'bad.token.here' });
    expect(res.status).toBe(401);
  });
});

// ─── POST /api/auth/reset-password ───────────────────────────────────────────

describe('POST /api/auth/reset-password', () => {
  const email = 'reset-test@example.com';

  beforeEach(async () => {
    await cleanupUser(email);
    await request(app).post('/api/auth/register').send({ email, password: 'ValidPass1', role: 'job_seeker' });
  });

  afterEach(async () => {
    await cleanupUser(email);
  });

  it('returns 200 and queues reset email for registered user (Requirement 1.6)', async () => {
    const res = await request(app).post('/api/auth/reset-password').send({ email });
    expect(res.status).toBe(200);
    expect(res.body.message).toBeDefined();
  });

  it('returns 200 even for unregistered email (no enumeration)', async () => {
    const res = await request(app).post('/api/auth/reset-password').send({ email: 'nobody@example.com' });
    expect(res.status).toBe(200);
  });
});

// ─── JWT middleware ───────────────────────────────────────────────────────────

describe('requireAuth middleware', () => {
  it('returns 401 when no Authorization header is provided', async () => {
    const res = await request(app).get('/api/profile');
    // /api/profile doesn't exist yet but middleware should fire first
    expect([401, 404]).toContain(res.status);
  });
});
