import { Router, type Request, type Response, type NextFunction } from 'express';
import { ZodError } from 'zod';
import { AnalyzeQrSchema } from '../../application/schemas/qr.schemas.js';
import type { AnalyzeQrUseCase } from '../../application/use-cases/analyze-qr.use-case.js';

/**
 * Extiende Request para incluir el userId extraído del header x-user-id.
 */
export interface UserIdRequest extends Request {
  userId?: string;
}

/**
 * Formatea un ZodError en respuesta HTTP 400 con detalles en español.
 */
function formatZodError(error: ZodError): object {
  return {
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Los datos enviados no son válidos',
      details: error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
    },
  };
}

/**
 * Middleware que extrae el userId del header x-user-id.
 * El API Gateway valida el JWT y reenvía el userId en este header.
 * Si el header no está presente, retorna HTTP 401.
 *
 * Validates: Requirements 6.1
 */
export function extractUserId(req: UserIdRequest, res: Response, next: NextFunction): void {
  const userId = req.headers['x-user-id'];
  if (!userId || typeof userId !== 'string') {
    res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Token de autenticación inválido o ausente.',
      },
    });
    return;
  }
  req.userId = userId;
  next();
}

/**
 * Crea el router Express con el endpoint REST de análisis de QR.
 *
 * - POST /qr — Analiza contenido de un QR (requiere userId del header x-user-id).
 *
 * @param analyzeQrUseCase Caso de uso de análisis de QR.
 * @returns Router Express configurado.
 *
 * Validates: Requirements 6.1, 6.3
 */
export function createQrRouter(analyzeQrUseCase: AnalyzeQrUseCase): Router {
  const router = Router();

  router.post(
    '/qr',
    extractUserId,
    async (req: UserIdRequest, res: Response, next: NextFunction) => {
      try {
        const parsed = AnalyzeQrSchema.parse(req.body);
        const result = await analyzeQrUseCase.execute({
          qrContent: parsed.qrContent,
          userId: req.userId!,
        });
        res.status(200).json(result);
      } catch (error) {
        if (error instanceof ZodError) {
          res.status(400).json(formatZodError(error));
          return;
        }
        next(error);
      }
    },
  );

  return router;
}
