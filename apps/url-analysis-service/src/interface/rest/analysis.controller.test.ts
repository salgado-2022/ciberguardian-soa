import request from 'supertest';
import type { Express } from 'express';

// Configurar variables de entorno ANTES de importar módulos del servicio
process.env.DATABASE_URL = ':memory:';
process.env.URL_ANALYSIS_PORT = '3001';
process.env.VIRUSTOTAL_API_KEY = '';
process.env.CACHE_TTL_MS = '86400000';

import { createApp } from '../../server.js';
import { closeDatabase } from '../../infrastructure/persistence/database.js';

let app: Express;

beforeAll(() => {
  app = createApp();
});

afterAll(() => {
  closeDatabase();
});

// ─── POST /api/v1/analysis/url ───

describe('POST /api/v1/analysis/url', () => {
  it('retorna 200 con resultado de análisis para URL válida', async () => {
    const res = await request(app)
      .post('/api/v1/analysis/url')
      .set('x-user-id', 'user-123')
      .send({ url: 'https://www.example.com' });

    expect(res.status).toBe(200);
    expect(res.body.analysisId).toBeDefined();
    expect(res.body.url).toBeDefined();
    expect(res.body.riskLevel).toBe('SEGURO');
    expect(res.body.detections).toBeDefined();
    expect(res.body.threatType).toBeDefined();
    expect(res.body.explanation).toBeDefined();
    expect(res.body.analyzedAt).toBeDefined();
    expect(res.body.cached).toBe(false);
  });

  it('retorna resultado cacheado en la segunda solicitud para la misma URL', async () => {
    // Primera solicitud
    await request(app)
      .post('/api/v1/analysis/url')
      .set('x-user-id', 'user-456')
      .send({ url: 'https://www.cached-test.com' });

    // Segunda solicitud — debe venir de caché
    const res = await request(app)
      .post('/api/v1/analysis/url')
      .set('x-user-id', 'user-456')
      .send({ url: 'https://www.cached-test.com' });

    expect(res.status).toBe(200);
    expect(res.body.cached).toBe(true);
  });

  it('retorna 401 si no se envía el header x-user-id', async () => {
    const res = await request(app)
      .post('/api/v1/analysis/url')
      .send({ url: 'https://www.example.com' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
    expect(res.body.error.message).toBe('Token de autenticación inválido o ausente.');
  });

  it('retorna 400 si la URL no es válida', async () => {
    const res = await request(app)
      .post('/api/v1/analysis/url')
      .set('x-user-id', 'user-123')
      .send({ url: 'no-es-una-url' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toBe('Los datos enviados no son válidos');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'url' }),
      ]),
    );
  });

  it('retorna 400 si la URL no comienza con http/https', async () => {
    const res = await request(app)
      .post('/api/v1/analysis/url')
      .set('x-user-id', 'user-123')
      .send({ url: 'ftp://files.example.com/doc.pdf' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('retorna 400 si no se envía body', async () => {
    const res = await request(app)
      .post('/api/v1/analysis/url')
      .set('x-user-id', 'user-123')
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

// ─── GET /api/v1/analysis/history ───

describe('GET /api/v1/analysis/history', () => {
  it('retorna 200 con historial paginado del usuario', async () => {
    // Primero crear un análisis para el usuario
    await request(app)
      .post('/api/v1/analysis/url')
      .set('x-user-id', 'user-history')
      .send({ url: 'https://www.history-test.com' });

    const res = await request(app)
      .get('/api/v1/analysis/history')
      .set('x-user-id', 'user-history');

    expect(res.status).toBe(200);
    expect(res.body.items).toBeDefined();
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.items.length).toBeGreaterThanOrEqual(1);
    expect(res.body.page).toBe(1);
    expect(res.body.limit).toBe(20);
    expect(res.body.total).toBeGreaterThanOrEqual(1);
  });

  it('retorna lista vacía para usuario sin análisis', async () => {
    const res = await request(app)
      .get('/api/v1/analysis/history')
      .set('x-user-id', 'user-sin-analisis');

    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([]);
    expect(res.body.total).toBe(0);
  });

  it('retorna 401 si no se envía el header x-user-id', async () => {
    const res = await request(app)
      .get('/api/v1/analysis/history');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});
