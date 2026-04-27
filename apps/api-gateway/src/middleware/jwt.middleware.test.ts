import jwt from 'jsonwebtoken';

// Mock fs para evitar leer archivo real de clave pública
jest.mock('node:fs', () => ({
  readFileSync: jest.fn().mockReturnValue('mock-public-key'),
}));

jest.mock('../config/env.js', () => ({
  config: {
    JWT_PUBLIC_KEY_PATH: './keys/public.pem',
  },
}));

jest.mock('jsonwebtoken');

import { jwtMiddleware, isPublicRoute } from './jwt.middleware.js';

function createMockReq(overrides: Record<string, any> = {}) {
  return {
    method: 'GET',
    path: '/api/v1/analysis/url',
    headers: {},
    ...overrides,
  } as any;
}

function createMockRes() {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('jwtMiddleware', () => {
  const next = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('permite acceso a rutas públicas sin token', () => {
    const req = createMockReq({ path: '/health' });
    const res = createMockRes();

    jwtMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('permite acceso a /api/v1/auth/login sin token', () => {
    const req = createMockReq({ path: '/api/v1/auth/login' });
    const res = createMockRes();

    jwtMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it('permite acceso a /api/v1/content/articles sin token', () => {
    const req = createMockReq({ path: '/api/v1/content/articles' });
    const res = createMockRes();

    jwtMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it('permite acceso GET a /api/v1/reports/heatmap sin token', () => {
    const req = createMockReq({ method: 'GET', path: '/api/v1/reports/heatmap' });
    const res = createMockRes();

    jwtMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it('retorna 401 cuando no hay header Authorization', () => {
    const req = createMockReq({ path: '/api/v1/analysis/url' });
    const res = createMockRes();

    jwtMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Token de autenticación inválido o ausente.',
      },
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('retorna 401 cuando el header no tiene formato Bearer', () => {
    const req = createMockReq({
      path: '/api/v1/analysis/url',
      headers: { authorization: 'Basic abc123' },
    });
    const res = createMockRes();

    jwtMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('inyecta x-user-id cuando el token es válido', () => {
    (jwt.verify as jest.Mock).mockReturnValue({
      sub: 'user-123',
      email: 'test@test.com',
      name: 'Test',
    });
    const req = createMockReq({
      path: '/api/v1/analysis/url',
      headers: { authorization: 'Bearer valid-token' },
    });
    const res = createMockRes();

    jwtMiddleware(req, res, next);

    expect(req.headers['x-user-id']).toBe('user-123');
    expect(next).toHaveBeenCalled();
  });

  it('retorna 401 con TOKEN_EXPIRED cuando el token ha expirado', () => {
    const expiredError = new jwt.TokenExpiredError('jwt expired', new Date());
    (jwt.verify as jest.Mock).mockImplementation(() => {
      throw expiredError;
    });
    const req = createMockReq({
      path: '/api/v1/analysis/url',
      headers: { authorization: 'Bearer expired-token' },
    });
    const res = createMockRes();

    jwtMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'TOKEN_EXPIRED',
        message: 'Tu sesión ha expirado. Inicia sesión nuevamente.',
      },
    });
  });

  it('retorna 401 con UNAUTHORIZED cuando el token tiene firma inválida', () => {
    (jwt.verify as jest.Mock).mockImplementation(() => {
      throw new Error('invalid signature');
    });
    const req = createMockReq({
      path: '/api/v1/analysis/url',
      headers: { authorization: 'Bearer bad-token' },
    });
    const res = createMockRes();

    jwtMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Token de autenticación inválido o ausente.',
      },
    });
  });
});

describe('isPublicRoute', () => {
  it('identifica /health como pública', () => {
    expect(isPublicRoute('GET', '/health')).toBe(true);
  });

  it('identifica /ready como pública', () => {
    expect(isPublicRoute('GET', '/ready')).toBe(true);
  });

  it('identifica /api/v1/auth/register como pública', () => {
    expect(isPublicRoute('POST', '/api/v1/auth/register')).toBe(true);
  });

  it('identifica /api/v1/content/articles/123 como pública', () => {
    expect(isPublicRoute('GET', '/api/v1/content/articles/123')).toBe(true);
  });

  it('identifica /api/v1/analysis/url como protegida', () => {
    expect(isPublicRoute('POST', '/api/v1/analysis/url')).toBe(false);
  });

  it('identifica /api/v1/notifications/alerts como protegida', () => {
    expect(isPublicRoute('GET', '/api/v1/notifications/alerts')).toBe(false);
  });
});
