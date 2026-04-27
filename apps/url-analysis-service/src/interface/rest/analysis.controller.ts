import { Router, type Request, type Response, type NextFunction } from 'express';
import { ZodError } from 'zod';
import { AnalyzeUrlSchema } from '../../application/schemas/analysis.schemas.js';
import type { AnalyzeUrlUseCase } from '../../application/use-cases/analyze-url.use-case.js';
import type { GetAnalysisHistoryUseCase } from '../../application/use-cases/get-analysis-history.use-case.js';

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
 * Validates: Requirements 3.5, 7.1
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
 * Crea el router Express con los endpoints REST de análisis de URLs.
 *
 * - POST /url — Analiza una URL (requiere userId del header x-user-id).
 * - GET /history — Historial de análisis del usuario (requiere userId del header x-user-id).
 *
 * @param analyzeUrlUseCase Caso de uso de análisis de URL.
 * @param getAnalysisHistoryUseCase Caso de uso de historial de análisis.
 * @returns Router Express configurado.
 *
 * Validates: Requirements 3.1, 3.5, 3.6, 7.1, 11.4
 */
export function createAnalysisRouter(
  analyzeUrlUseCase: AnalyzeUrlUseCase,
  getAnalysisHistoryUseCase: GetAnalysisHistoryUseCase,
): Router {
  const router = Router();

  // Aplicar middleware de extracción de userId a todas las rutas
  router.use(extractUserId);

  /**
   * POST /url — Analizar una URL.
   * Valida body con AnalyzeUrlSchema, extrae userId del request,
   * invoca AnalyzeUrlUseCase y retorna el resultado.
   */
  router.post('/url', async (req: UserIdRequest, res: Response, next: NextFunction) => {
    try {
      const parsed = AnalyzeUrlSchema.parse(req.body);
      const result = await analyzeUrlUseCase.execute({
        url: parsed.url,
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
  });

  /**
   * GET /history — Historial de análisis del usuario.
   * Extrae userId del request e invoca GetAnalysisHistoryUseCase.
   */
  router.get('/history', async (req: UserIdRequest, res: Response, next: NextFunction) => {
    try {
      const result = await getAnalysisHistoryUseCase.execute({
        userId: req.userId!,
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
