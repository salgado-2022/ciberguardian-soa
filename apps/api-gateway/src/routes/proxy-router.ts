import { Router, type Request, type Response, type NextFunction } from 'express';
import axios from 'axios';
import { config } from '../config/env.js';

/**
 * Mapeo de prefijos de ruta a URLs de servicios backend.
 * El orden importa: rutas más específicas primero.
 */
const ROUTE_MAP: Array<{ prefix: string; targetUrl: string }> = [
  { prefix: '/api/v1/auth', targetUrl: config.AUTH_SERVICE_URL },
  { prefix: '/api/v1/analysis/url', targetUrl: config.URL_ANALYSIS_SERVICE_URL },
  { prefix: '/api/v1/analysis/history', targetUrl: config.URL_ANALYSIS_SERVICE_URL },
  { prefix: '/api/v1/analysis/file', targetUrl: config.FILE_ANALYSIS_SERVICE_URL },
  { prefix: '/api/v1/analysis/qr', targetUrl: config.QR_SCANNER_SERVICE_URL },
  { prefix: '/api/v1/notifications', targetUrl: config.NOTIFICATIONS_SERVICE_URL },
  { prefix: '/api/v1/reports', targetUrl: config.REPORTS_SERVICE_URL },
  { prefix: '/api/v1/content', targetUrl: config.CONTENT_SERVICE_URL },
];

/**
 * Encuentra la URL del servicio backend correspondiente al path de la solicitud.
 */
function resolveTarget(path: string): string | null {
  for (const route of ROUTE_MAP) {
    if (path.startsWith(route.prefix)) {
      return route.targetUrl;
    }
  }
  return null;
}

/**
 * Proxy handler que reenvía la solicitud al servicio backend correspondiente.
 * Preserva el path original, headers relevantes y el body.
 * Para file uploads (multipart), reenvía el body raw.
 */
async function proxyHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  const fullPath = req.originalUrl.split('?')[0]; // Path sin query string
  const targetUrl = resolveTarget(fullPath);

  if (!targetUrl) {
    next(); // Dejar pasar a otros handlers (404 será manejado por Express)
    return;
  }

  try {
    const headers: Record<string, string> = {
      'content-type': req.headers['content-type'] || 'application/json',
    };

    // Reenviar x-user-id al servicio backend
    if (req.headers['x-user-id']) {
      headers['x-user-id'] = req.headers['x-user-id'] as string;
    }

    // Reenviar authorization header
    if (req.headers.authorization) {
      headers['authorization'] = req.headers.authorization;
    }

    const isMultipart = (req.headers['content-type'] || '').includes('multipart/form-data');

    const response = await axios({
      method: req.method as any,
      url: `${targetUrl}${fullPath}`,
      headers,
      data: isMultipart ? req : req.body,
      params: req.query,
      timeout: 10_000,
      validateStatus: () => true,
      ...(isMultipart && {
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
      }),
    });

    res.status(response.status);

    // Copiar headers de respuesta relevantes del backend
    const responseHeaders = response.headers;
    if (responseHeaders['content-type']) {
      res.setHeader('content-type', String(responseHeaders['content-type']));
    }

    res.json(response.data);
  } catch (err) {
    next(err);
  }
}

/**
 * Crea el router proxy que mapea prefijos /api/v1/* a servicios backend.
 */
export function createProxyRouter(): Router {
  const router = Router();
  // Usar middleware sin path para que req.path conserve la ruta completa
  router.use(proxyHandler as any);
  return router;
}

/** Exportar para testing */
export { resolveTarget, ROUTE_MAP };
