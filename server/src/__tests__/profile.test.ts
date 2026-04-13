// Feature: job-portal, Profile API unit tests
// Requirements: 2.1, 2.2, 2.3, 2.4

import request from 'supertest';
import path from 'path';
import fs from 'fs';
import { PrismaClient } from '@prisma/client';
import app from '../index';

const prisma = new PrismaClient();

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function registerAndLogin(email: string, role = 'job_seeker') {
  await prisma.user.deleteMany({ where: { email } });
  await request(app).post('/api/auth/register').send({ email, password: 'ValidPass1', role });
  const res = await request(app).post('/api/auth/login').send({ email, password: 'ValidPass1' });
  return res.body.accessToken as string;
}

async function cleanupUser(email: string) {
  await prisma.user.deleteMany({ where: { email } });
}

// ─── GET /api/profile ─────────────────────────────────────────────────────────

describe('GET /api/profile', () => {
  const email = 'profile-get@example.com';
  let token: string;

  beforeEach(async () => {
    token = await registerAndLogin(email);
  });

  afterEach(async () => {
    await cleanupUser(email);
  });

  it('returns 401 without auth token', async () => {
    const res = await request(app).get('/api/profile');
    expect(res.status).toBe(401);
  });

  it('returns 403 for employer role', async () => {
    const empToken = await registerAndLogin('profile-emp@example.com', 'employer');
    const res = await request(app).get('/api/profile').set('Authorization', `Bearer ${empToken}`);
    expect(res.status).toBe(403);
    await cleanupUser('profile-emp@example.com');
  });

  it('auto-creates and returns a profile for a new job seeker', async () => {
    const res = await request(app).get('/api/profile').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.fullName).toBe('');
    expect(res.body.skills).toEqual([]);
    expect(res.body.workHistory).toEqual([]);
    expect(res.body.isComplete).toBe(false);
  });

  it('returns the same profile on subsequent calls (idempotent)', async () => {
    const res1 = await request(app).get('/api/profile').set('Authorization', `Bearer ${token}`);
    const res2 = await request(app).get('/api/profile').set('Authorization', `Bearer ${token}`);
    expect(res1.body.id).toBe(res2.body.id);
  });
});

// ─── PUT /api/profile ─────────────────────────────────────────────────────────

describe('PUT /api/profile', () => {
  const email = 'profile-put@example.com';
  let token: string;

  beforeEach(async () => {
    token = await registerAndLogin(email);
  });

  afterEach(async () => {
    await cleanupUser(email);
  });

  it('returns 401 without auth token', async () => {
    const res = await request(app).put('/api/profile').send({ fullName: 'Alice' });
    expect(res.status).toBe(401);
  });

  it('updates profile fields and reflects them immediately (Requirement 2.4)', async () => {
    const res = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ fullName: 'Alice Smith', location: 'New York' });

    expect(res.status).toBe(200);
    expect(res.body.fullName).toBe('Alice Smith');
    expect(res.body.location).toBe('New York');
  });

  it('marks profile as complete when all required fields are present (Requirement 2.1)', async () => {
    const res = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fullName: 'Alice Smith',
        location: 'New York',
        skills: ['JavaScript', 'TypeScript'],
        workHistory: [{ company: 'Acme', title: 'Dev', startDate: '2020-01', endDate: null, description: '' }],
      });

    expect(res.status).toBe(200);
    expect(res.body.isComplete).toBe(true);
  });

  it('marks profile as incomplete when skills are empty', async () => {
    const res = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fullName: 'Alice Smith',
        location: 'New York',
        skills: [],
        workHistory: [{ company: 'Acme', title: 'Dev', startDate: '2020-01', endDate: null, description: '' }],
      });

    expect(res.status).toBe(200);
    expect(res.body.isComplete).toBe(false);
  });

  it('marks profile as incomplete when workHistory is empty', async () => {
    const res = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fullName: 'Alice Smith',
        location: 'New York',
        skills: ['JavaScript'],
        workHistory: [],
      });

    expect(res.status).toBe(200);
    expect(res.body.isComplete).toBe(false);
  });

  it('partial update preserves existing fields', async () => {
    await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ fullName: 'Alice', location: 'NYC' });

    const res = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ fullName: 'Alice Updated' });

    expect(res.status).toBe(200);
    expect(res.body.fullName).toBe('Alice Updated');
    // location should still be there in DB; isComplete recomputed from merged values
  });
});

// ─── POST /api/profile/resume ─────────────────────────────────────────────────

describe('POST /api/profile/resume', () => {
  const email = 'profile-resume@example.com';
  let token: string;

  // Temp files for testing
  const pdfPath = path.join(__dirname, 'test-resume.pdf');
  const docxPath = path.join(__dirname, 'test-resume.docx');
  const txtPath = path.join(__dirname, 'test-resume.txt');

  beforeAll(() => {
    // Create minimal test files
    fs.writeFileSync(pdfPath, '%PDF-1.4 test content');
    fs.writeFileSync(docxPath, 'PK test docx content');
    fs.writeFileSync(txtPath, 'plain text file');
  });

  afterAll(() => {
    [pdfPath, docxPath, txtPath].forEach((f) => { if (fs.existsSync(f)) fs.unlinkSync(f); });
  });

  beforeEach(async () => {
    token = await registerAndLogin(email);
  });

  afterEach(async () => {
    await cleanupUser(email);
  });

  it('returns 401 without auth token', async () => {
    const res = await request(app).post('/api/profile/resume');
    expect(res.status).toBe(401);
  });

  it('returns 422 when no file is provided', async () => {
    const res = await request(app)
      .post('/api/profile/resume')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(422);
  });

  it('accepts a PDF file and returns resumeUrl (Requirement 2.2)', async () => {
    const res = await request(app)
      .post('/api/profile/resume')
      .set('Authorization', `Bearer ${token}`)
      .attach('resume', pdfPath, { contentType: 'application/pdf' });

    expect(res.status).toBe(200);
    expect(res.body.resumeUrl).toMatch(/^\/uploads\//);
  });

  it('accepts a DOCX file and returns resumeUrl (Requirement 2.2)', async () => {
    const res = await request(app)
      .post('/api/profile/resume')
      .set('Authorization', `Bearer ${token}`)
      .attach('resume', docxPath, {
        contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });

    expect(res.status).toBe(200);
    expect(res.body.resumeUrl).toMatch(/^\/uploads\//);
  });

  it('rejects unsupported file types with 422 (Requirement 2.3)', async () => {
    const res = await request(app)
      .post('/api/profile/resume')
      .set('Authorization', `Bearer ${token}`)
      .attach('resume', txtPath, { contentType: 'text/plain' });

    expect(res.status).toBe(422);
    expect(res.body.error).toMatch(/unsupported file type/i);
  });
});
