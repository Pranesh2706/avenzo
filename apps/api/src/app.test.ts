import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { z } from 'zod';

vi.mock('./lib/prisma.js', () => ({
  prisma: { $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]) },
}));

const { createApp } = await import('./app.js');
const { validate } = await import('./middleware/validate.js');
const { AppError } = await import('./utils/AppError.js');

describe('API foundation', () => {
  const app = createApp();

  it('reports health with a request id', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', database: 'up' });
    expect(res.headers['x-request-id']).toBeTruthy();
  });

  it('sets security headers', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('returns a JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatchObject({ code: 'NOT_FOUND' });
    expect(res.body.error.requestId).toBeTruthy();
  });

  it('rejects malformed JSON with a 400', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('content-type', 'application/json')
      .send('{"broken":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });
});

describe('validate middleware and error handler', async () => {
  const express = (await import('express')).default;
  const { errorHandler } = await import('./middleware/errorHandler.js');

  const app = express();
  app.use(express.json());
  app.post('/echo', validate({ body: z.object({ name: z.string().min(2) }) }), (req, res) => {
    res.json(req.body);
  });
  app.get('/conflict', () => {
    throw AppError.conflict('Email already registered');
  });
  app.get('/boom', () => {
    throw new Error('secret internal detail');
  });
  app.use(errorHandler);

  it('strips unknown fields', async () => {
    const res = await request(app).post('/echo').send({ name: 'Asha', isAdmin: true });
    expect(res.body).toEqual({ name: 'Asha' });
  });

  it('returns field-level validation errors', async () => {
    const res = await request(app).post('/echo').send({ name: 'A' });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe('name');
  });

  it('passes AppError status and message through', async () => {
    const res = await request(app).get('/conflict');
    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('Email already registered');
  });

  it('hides internal error messages', async () => {
    const res = await request(app).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body.error.message).not.toContain('secret');
  });
});
