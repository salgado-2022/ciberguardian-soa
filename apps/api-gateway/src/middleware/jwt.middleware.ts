import fs from 'node:fs';
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { JwtPayload } from '@ciberguardian/shared-types';
import { config } from '../config/env.js';

/**
 * Rutas públicas que no requieren autenticación JWT.
 * Incluye health checks, auth endpoints y contenido educativo.
 */
const PUBLIC_ROUTES: string[] = [
  '/health',
  '/ready',
  '/api/v1/auth/login',
  '/api/v1/auth/register',
  '/api/v1/auth/refresh',
  '/api/v1/auth/google',
];

/**
 * Prefijos de rutas públicas — cualquier ruta que comience con estos prefijos
 * se considera pública (ej: /api/v1/content/articles, /api/v1/content/articles/:id).
 */
const PUBLIC_PREFIXES: string[] = [
  '/api/v1/content/',
];

/**
 * Rutas públicas exactas adicionales para endpoints GET específicos.
 */
const PUBLIC_GET_ROUTES: string[] = [
  '/api/v1/reports/heatmap',
  '/api/v1/reports/recent',
];

/** Clave pública RSA para verificación de tokens JWT RS256. */
let publicKey: string;

/**
 * Carga la clave pública RSA desde el path configurado.
 * Se ejecuta de forma lazy en la primera invocación.
 */
function getPublicKey(): string {
  if (!publicKey) {
    publicKey = fs.readFileSync(config.JWT_PUBLIC_KEY_PATH, 'utf-8');
  }
  return publicKey;
}

/**
 * Determina si una ruta es pública (no requiere JWT).
 */
function isPublicRoute(method: string, path: string): boolean {
  if (PUBLIC_ROUTES.includes(path)) return true;
  if (PUBLIC_PREFIXES.some((prefix) => path.startsWith(prefix))) return true;
  if (method === 'GET' && PUBLIC_GET_ROUTES.includes(path)) return true;
  return false;
}

/**
 * Middleware de autenticación JWT RS256 para el API Gateway.
 * Verifica el token del header Authorization: Bearer, extrae userId
 * del payload.sub y lo inyecta como header x-user-id para los servicios backend.
 * Las rutas públicas se dejan pasar sin verificación.
 */
export function jwtMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (isPublicRoute(req.method, req.path)) {
    next();
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Token de autenticación inválido o ausente.',
      },
    });
    return;
  }

  const token = authHeader.slice(7);

  try {
    const payload = jwt.verify(token, getPublicKey(), {
      algorithms: ['RS256'],
    }) as JwtPayload;

    // Inyectar userId como header para servicios backend
    req.headers['x-user-id'] = payload.sub;
    next();
  } catch (err: unknown) {
    const isExpired = err instanceof jwt.TokenExpiredError;
    res.status(401).json({
      error: {
        code: isExpired ? 'TOKEN_EXPIRED' : 'UNAUTHORIZED',
        message: isExpired
          ? 'Tu sesión ha expirado. Inicia sesión nuevamente.'
          : 'Token de autenticación inválido o ausente.',
      },
    });
  }
}

/** Exportar para testing */
export { isPublicRoute };
