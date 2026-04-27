import express, { type Express } from 'express';
import axios from 'axios';
import { buildHealthResponse, buildReadyResponse } from '@ciberguardian/shared-utils';
import { config } from './config/env.js';
import { jwtMiddleware } from './middleware/jwt.middleware.js';
import { rateLimitMiddleware } from './middleware/rate-limit.middleware.js';
import { zodValidationMiddleware } from './middleware/zod-validation.middleware.js';
import { securityHeadersMiddleware } from './middleware/security-headers.middleware.js';
import { timeoutMiddleware } from './middleware/timeout.middleware.js';
import { gatewayErrorHandler } from './middleware/error-handler.middleware.js';
import { createProxyRouter } from './routes/proxy-router.js';

/**
 * URLs de todos los servicios backend para health check consolidado.
 */
const SERVICE_URLS: Record<string, string> = {
  'auth-service': config.AUTH_SERVICE_URL,
  'url-analysis-service': config.URL_ANALYSIS_SERVICE_URL,
  'file-analysis-service': config.FILE_ANALYSIS_SERVICE_URL,
  'qr-scanner-service': config.QR_SCANNER_SERVICE_URL,
  'notifications-service': config.NOTIFICATIONS_SERVICE_URL,
  'reports-service': config.REPORTS_SERVICE_URL,
  'content-service': config.CONTENT_SERVICE_URL,
};

/**
 * Consulta el /health de un servicio backend.
 * Retorna 'ok' si responde correctamente, 'degraded' si falla.
 */
async function checkServiceHealth(
  name: string,
  url: string,
): Promise<{ service: string; status: string }> {
  try {
    const response = await axios.get(`${url}/health`, { timeout: 3000 });
    return { service: name, status: response.data?.status === 'ok' ? 'ok' : 'degraded' };
  } catch {
    return { service: name, status: 'degraded' };
  }
}

/**
 * Crea y configura la aplicación Express del API Gateway.
 * Monta todos los middleware en orden: security headers → JWT → rate limit →
 * Zod validation → timeout → proxy router → error handler.
 */
export function createApp(): Express {
  const app = express();

  // Security headers en todas las respuestas
  app.use(securityHeadersMiddleware);

  // Parse JSON body (excepto multipart)
  app.use((req, res, next) => {
    if ((req.headers['content-type'] || '').includes('multipart/form-data')) {
      next();
      return;
    }
    express.json()(req, res, next);
  });

  // ─── Health / Ready (sin auth) ───
  app.get('/health', (_req, res) => {
    res.json(buildHealthResponse('api-gateway'));
  });

  app.get('/ready', (_req, res) => {
    res.json(buildReadyResponse('api-gateway', { gateway: true }));
  });

  // ─── Health check consolidado ───
  app.get('/api/v1/status', async (_req, res) => {
    const checks = await Promise.all(
      Object.entries(SERVICE_URLS).map(([name, url]) =>
        checkServiceHealth(name, url),
      ),
    );

    const services: Record<string, string> = {};
    for (const check of checks) {
      services[check.service] = check.status;
    }

    const allOk = checks.every((c) => c.status === 'ok');

    res.json({
      status: allOk ? 'ok' : 'degraded',
      service: 'api-gateway',
      timestamp: new Date().toISOString(),
      services,
    });
  });

  // ─── Middleware pipeline ───
  app.use(jwtMiddleware);
  app.use(rateLimitMiddleware);
  app.use(zodValidationMiddleware);
  app.use(timeoutMiddleware);

  // ─── Proxy router ───
  app.use(createProxyRouter());

  // ─── Error handler (must be last) ───
  app.use(gatewayErrorHandler);

  return app;
}
