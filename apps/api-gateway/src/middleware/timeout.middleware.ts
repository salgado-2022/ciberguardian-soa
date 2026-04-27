import type { Request, Response, NextFunction } from 'express';

const PROXY_TIMEOUT_MS = 10_000;

/**
 * Middleware de timeout para solicitudes proxy.
 * Establece un timeout de 10 segundos. Si la respuesta no se envía
 * antes del timeout, retorna HTTP 503 con mensaje en español.
 */
export function timeoutMiddleware(req: Request, res: Response, next: NextFunction): void {
  const timer = setTimeout(() => {
    if (!res.headersSent) {
      res.status(503).json({
        error: {
          code: 'GATEWAY_TIMEOUT',
          message: 'El servicio no respondió a tiempo. Intenta de nuevo.',
        },
      });
    }
  }, PROXY_TIMEOUT_MS);

  // Limpiar el timer cuando la respuesta se complete
  res.on('finish', () => clearTimeout(timer));
  res.on('close', () => clearTimeout(timer));

  next();
}

export { PROXY_TIMEOUT_MS };
