import { buildHealthResponse, buildReadyResponse } from './health';

describe('buildHealthResponse', () => {
  it('retorna status ok, service name y timestamp ISO 8601', () => {
    const result = buildHealthResponse('test-service');
    expect(result.status).toBe('ok');
    expect(result.service).toBe('test-service');
    expect(typeof result.timestamp).toBe('string');
    expect(() => new Date(result.timestamp as string)).not.toThrow();
  });

  it('incluye extras opcionales', () => {
    const result = buildHealthResponse('svc', { circuitBreaker: 'CLOSED' });
    expect(result.circuitBreaker).toBe('CLOSED');
  });
});

describe('buildReadyResponse', () => {
  it('retorna ready cuando todos los checks son true', () => {
    const result = buildReadyResponse('svc', { db: true, cache: true });
    expect(result.status).toBe('ready');
    expect(result.service).toBe('svc');
    expect(result.checks).toEqual({ db: true, cache: true });
  });

  it('retorna not_ready cuando algún check es false', () => {
    const result = buildReadyResponse('svc', { db: true, cache: false });
    expect(result.status).toBe('not_ready');
  });

  it('retorna ready cuando checks está vacío', () => {
    const result = buildReadyResponse('svc', {});
    expect(result.status).toBe('ready');
  });

  it('incluye timestamp ISO 8601', () => {
    const result = buildReadyResponse('svc', {});
    expect(typeof result.timestamp).toBe('string');
    const date = new Date(result.timestamp as string);
    expect(date.toISOString()).toBe(result.timestamp);
  });
});
