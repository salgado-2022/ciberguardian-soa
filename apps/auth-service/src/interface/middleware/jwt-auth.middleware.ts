import type { Request, Response, NextFunction } from 'express';
import type { JwtService } from '../../application/services/jwt.service.js';

/**
 * Extiende la interfaz Request de Express para incluir el userId extraído del JWT.
 */
export interface AuthenticatedRequest extends Request {
  userId?: string;
}

/**
 * Crea un middleware que valida el token JWT del header Authorization.
 * Extrae el Bearer token, lo verifica con JwtService y adjunta userId al request.
 *
 * @param jwtService Instancia del servicio JWT para verificar tokens.
 * @returns Middleware Express que protege rutas con autenticación JWT RS256.
 */
export function createJwtAuthMiddleware(jwtService: JwtService) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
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
      const payload = jwtService.verifyAccessToken(token);
      req.userId = payload.sub;
      next();
    } catch {
      res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Token de autenticación inválido o ausente.',
        },
      });
    }
  };
}
