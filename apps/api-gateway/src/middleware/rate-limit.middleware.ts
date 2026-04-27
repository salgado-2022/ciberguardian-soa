import type { Request, Response, NextFunction } from 'express';
import { config } from '../config/env.js';

interface RateLimitEntry {
  count: number;
  windowStart: number;
}

/** Almacén en memoria de contadores por usuario. */
const userLimits = new Map<string, RateLimitEntry>();

/**
 * Determina si la ruta es una solicitud de análisis sujeta a rate limiting.
 * Solo aplica a POST /api/v1/analysis/* (URL, archivo, QR).
 */
function isAnalysisRoute(method: string, path: string): boolean {
  return method === 'POST' && path.startsWith('/api/v1/analysis/');
}

/**
 * Middleware de rate limiting por usuario autenticado.
 * Limita a RATE_LIMIT_MAX (20) solicitudes de análisis por ventana de RATE_LIMIT_WINDOW_MS (1 hora).
 * Aplica solo a rutas POST /api/v1/analysis/*.
 * Retorna HTTP 429 con mensaje en español cuando se excede el límite.
 */
export function rateLimitMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (!isAnalysisRoute(req.method, req.path)) {
    next();
    return;
  }

  const userId = req.headers['x-user-id'] as string | undefined;
  if (!userId) {
    next();
    return;
  }

  const now = Date.now();
  const entry = userLimits.get(userId);

  if (!entry || now - entry.windowStart >= config.RATE_LIMIT_WINDOW_MS) {
    // Nueva ventana
    userLimits.set(userId, { count: 1, windowStart: now });
    next();
    return;
  }

  if (entry.count >= config.RATE_LIMIT_MAX) {
    res.status(429).json({
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Has excedido el límite de análisis. Intenta de nuevo en una hora.',
      },
    });
    return;
  }

  entry.count++;
  next();
}

/**
 * Limpia el almacén de rate limiting. Útil para testing.
 */
export function clearRateLimits(): void {
  userLimits.clear();
}

/** Exportar para testing */
export { userLimits, isAnalysisRoute };
