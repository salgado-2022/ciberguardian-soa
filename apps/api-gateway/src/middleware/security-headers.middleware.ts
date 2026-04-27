import type { Request, Response, NextFunction } from 'express';

/**
 * Middleware de headers de seguridad para el API Gateway.
 * Agrega X-Content-Type-Options y X-Frame-Options a todas las respuestas.
 */
export function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
}
