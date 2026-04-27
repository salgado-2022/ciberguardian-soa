jest.mock('../config/env.js', () => ({
  config: {
    AUTH_SERVICE_URL: 'http://localhost:3000',
    URL_ANALYSIS_SERVICE_URL: 'http://localhost:3001',
    FILE_ANALYSIS_SERVICE_URL: 'http://localhost:3002',
    QR_SCANNER_SERVICE_URL: 'http://localhost:3003',
    NOTIFICATIONS_SERVICE_URL: 'http://localhost:3004',
    REPORTS_SERVICE_URL: 'http://localhost:3005',
    CONTENT_SERVICE_URL: 'http://localhost:3006',
  },
}));

import { resolveTarget } from './proxy-router.js';

describe('resolveTarget', () => {
  it('resuelve /api/v1/auth/login al auth-service', () => {
    expect(resolveTarget('/api/v1/auth/login')).toBe('http://localhost:3000');
  });

  it('resuelve /api/v1/auth/register al auth-service', () => {
    expect(resolveTarget('/api/v1/auth/register')).toBe('http://localhost:3000');
  });

  it('resuelve /api/v1/analysis/url al url-analysis-service', () => {
    expect(resolveTarget('/api/v1/analysis/url')).toBe('http://localhost:3001');
  });

  it('resuelve /api/v1/analysis/history al url-analysis-service', () => {
    expect(resolveTarget('/api/v1/analysis/history')).toBe('http://localhost:3001');
  });

  it('resuelve /api/v1/analysis/file al file-analysis-service', () => {
    expect(resolveTarget('/api/v1/analysis/file')).toBe('http://localhost:3002');
  });

  it('resuelve /api/v1/analysis/qr al qr-scanner-service', () => {
    expect(resolveTarget('/api/v1/analysis/qr')).toBe('http://localhost:3003');
  });

  it('resuelve /api/v1/notifications/subscribe al notifications-service', () => {
    expect(resolveTarget('/api/v1/notifications/subscribe')).toBe('http://localhost:3004');
  });

  it('resuelve /api/v1/reports al reports-service', () => {
    expect(resolveTarget('/api/v1/reports')).toBe('http://localhost:3005');
  });

  it('resuelve /api/v1/reports/heatmap al reports-service', () => {
    expect(resolveTarget('/api/v1/reports/heatmap')).toBe('http://localhost:3005');
  });

  it('resuelve /api/v1/content/articles al content-service', () => {
    expect(resolveTarget('/api/v1/content/articles')).toBe('http://localhost:3006');
  });

  it('retorna null para rutas no mapeadas', () => {
    expect(resolveTarget('/api/v1/unknown')).toBeNull();
  });
});
