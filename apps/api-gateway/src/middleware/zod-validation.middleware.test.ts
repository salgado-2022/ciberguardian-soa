import { jest } from '@jest/globals';
import { zodValidationMiddleware } from './zod-validation.middleware.js';

function createMockReq(method: string, path: string, body: any = {}) {
  return { method, path, body } as any;
}

function createMockRes() {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('zodValidationMiddleware', () => {
  const next = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('deja pasar rutas sin esquema definido', () => {
    const req = createMockReq('GET', '/api/v1/analysis/history');
    const res = createMockRes();

    zodValidationMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  // ─── Register ───
  it('valida registro exitoso', () => {
    const req = createMockReq('POST', '/api/v1/auth/register', {
      email: 'test@example.com',
      password: '12345678',
      name: 'Juan',
    });
    const res = createMockRes();

    zodValidationMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it('rechaza registro con email inválido', () => {
    const req = createMockReq('POST', '/api/v1/auth/register', {
      email: 'not-an-email',
      password: '12345678',
      name: 'Juan',
    });
    const res = createMockRes();

    zodValidationMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    const body = res.json.mock.calls[0][0];
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'email' }),
      ]),
    );
  });

  it('rechaza registro con contraseña corta', () => {
    const req = createMockReq('POST', '/api/v1/auth/register', {
      email: 'test@example.com',
      password: '123',
      name: 'Juan',
    });
    const res = createMockRes();

    zodValidationMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    const body = res.json.mock.calls[0][0];
    expect(body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'password' }),
      ]),
    );
  });

  // ─── Analyze URL ───
  it('valida URL de análisis exitosa', () => {
    const req = createMockReq('POST', '/api/v1/analysis/url', {
      url: 'https://example.com',
    });
    const res = createMockRes();

    zodValidationMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it('rechaza URL inválida', () => {
    const req = createMockReq('POST', '/api/v1/analysis/url', {
      url: 'not-a-url',
    });
    const res = createMockRes();

    zodValidationMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  // ─── Create Report ───
  it('valida reporte comunitario exitoso', () => {
    const req = createMockReq('POST', '/api/v1/reports', {
      url: 'https://phishing.com',
      city: 'Bogotá',
      channel: 'WhatsApp',
    });
    const res = createMockRes();

    zodValidationMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it('rechaza reporte con ciudad inválida', () => {
    const req = createMockReq('POST', '/api/v1/reports', {
      url: 'https://phishing.com',
      city: 'Cartagena',
      channel: 'WhatsApp',
    });
    const res = createMockRes();

    zodValidationMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    const body = res.json.mock.calls[0][0];
    expect(body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'city' }),
      ]),
    );
  });

  // ─── QR ───
  it('valida contenido QR exitoso', () => {
    const req = createMockReq('POST', '/api/v1/analysis/qr', {
      qrContent: 'https://example.com',
    });
    const res = createMockRes();

    zodValidationMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it('rechaza contenido QR vacío', () => {
    const req = createMockReq('POST', '/api/v1/analysis/qr', {
      qrContent: '',
    });
    const res = createMockRes();

    zodValidationMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  // ─── Subscribe ───
  it('valida suscripción con UUID válido', () => {
    const req = createMockReq('POST', '/api/v1/notifications/subscribe', {
      analysisId: '550e8400-e29b-41d4-a716-446655440000',
    });
    const res = createMockRes();

    zodValidationMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it('rechaza suscripción con UUID inválido', () => {
    const req = createMockReq('POST', '/api/v1/notifications/subscribe', {
      analysisId: 'not-a-uuid',
    });
    const res = createMockRes();

    zodValidationMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
  });
});
