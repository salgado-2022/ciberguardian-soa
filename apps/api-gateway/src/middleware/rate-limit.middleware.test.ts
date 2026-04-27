jest.mock('../config/env.js', () => ({
  config: {
    RATE_LIMIT_MAX: 20,
    RATE_LIMIT_WINDOW_MS: 3600000,
  },
}));

import { rateLimitMiddleware, clearRateLimits, isAnalysisRoute } from './rate-limit.middleware.js';

function createMockReq(overrides: Record<string, any> = {}) {
  return {
    method: 'POST',
    path: '/api/v1/analysis/url',
    headers: { 'x-user-id': 'user-1' },
    ...overrides,
  } as any;
}

function createMockRes() {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('rateLimitMiddleware', () => {
  const next = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    clearRateLimits();
  });

  it('permite la primera solicitud de análisis', () => {
    const req = createMockReq();
    const res = createMockRes();

    rateLimitMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('permite 20 solicitudes dentro de la ventana', () => {
    for (let i = 0; i < 20; i++) {
      const req = createMockReq();
      const res = createMockRes();
      const n = jest.fn();
      rateLimitMiddleware(req, res, n);
      expect(n).toHaveBeenCalled();
    }
  });

  it('bloquea la solicitud 21 con HTTP 429', () => {
    for (let i = 0; i < 20; i++) {
      rateLimitMiddleware(createMockReq(), createMockRes(), jest.fn());
    }

    const req = createMockReq();
    const res = createMockRes();
    const n = jest.fn();
    rateLimitMiddleware(req, res, n);

    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Has excedido el límite de análisis. Intenta de nuevo en una hora.',
      },
    });
    expect(n).not.toHaveBeenCalled();
  });

  it('no aplica rate limit a rutas que no son de análisis', () => {
    const req = createMockReq({ path: '/api/v1/auth/login' });
    const res = createMockRes();

    rateLimitMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it('no aplica rate limit a solicitudes GET', () => {
    const req = createMockReq({ method: 'GET', path: '/api/v1/analysis/history' });
    const res = createMockRes();

    rateLimitMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it('mantiene contadores independientes por usuario', () => {
    for (let i = 0; i < 20; i++) {
      rateLimitMiddleware(
        createMockReq({ headers: { 'x-user-id': 'user-1' } }),
        createMockRes(),
        jest.fn(),
      );
    }

    const req = createMockReq({ headers: { 'x-user-id': 'user-2' } });
    const res = createMockRes();
    const n = jest.fn();
    rateLimitMiddleware(req, res, n);

    expect(n).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('permite solicitudes sin x-user-id (sin rate limit)', () => {
    const req = createMockReq({ headers: {} });
    const res = createMockRes();

    rateLimitMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
  });
});

describe('isAnalysisRoute', () => {
  it('identifica POST /api/v1/analysis/url como ruta de análisis', () => {
    expect(isAnalysisRoute('POST', '/api/v1/analysis/url')).toBe(true);
  });

  it('identifica POST /api/v1/analysis/file como ruta de análisis', () => {
    expect(isAnalysisRoute('POST', '/api/v1/analysis/file')).toBe(true);
  });

  it('identifica POST /api/v1/analysis/qr como ruta de análisis', () => {
    expect(isAnalysisRoute('POST', '/api/v1/analysis/qr')).toBe(true);
  });

  it('no identifica GET /api/v1/analysis/history como ruta de análisis', () => {
    expect(isAnalysisRoute('GET', '/api/v1/analysis/history')).toBe(false);
  });

  it('no identifica POST /api/v1/auth/login como ruta de análisis', () => {
    expect(isAnalysisRoute('POST', '/api/v1/auth/login')).toBe(false);
  });
});
