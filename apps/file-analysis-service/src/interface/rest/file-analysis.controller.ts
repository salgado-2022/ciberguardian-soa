import { Router, type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import { fileValidationMiddleware } from '../middleware/file-validation.middleware';
import type { AnalyzeFileUseCase } from '../../application/use-cases/analyze-file.use-case';

/** Tamaño máximo de archivo para multer: 32 MB. */
const MAX_FILE_SIZE = 32 * 1024 * 1024;

/**
 * Configuración de multer para almacenamiento en memoria.
 * El archivo se recibe como Buffer en req.file.buffer.
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
});

/**
 * Extiende Request para incluir el userId extraído del header x-user-id.
 */
export interface UserIdRequest extends Request {
  userId?: string;
}

/**
 * Middleware que extrae el userId del header x-user-id.
 * El API Gateway valida el JWT y reenvía el userId en este header.
 * Si el header no está presente, retorna HTTP 401.
 *
 * Validates: Requirements 5.1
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
 * Crea el router Express con el endpoint REST de análisis de archivos.
 *
 * - POST /file — Analiza un archivo (multipart/form-data, requiere userId del header x-user-id).
 *
 * Pipeline: extractUserId → multer (single 'file') → fileValidationMiddleware → use case
 *
 * @param analyzeFileUseCase Caso de uso de análisis de archivo.
 * @returns Router Express configurado.
 *
 * Validates: Requirements 5.1, 5.2, 5.3, 11.5
 */
export function createFileAnalysisRouter(
  analyzeFileUseCase: AnalyzeFileUseCase,
): Router {
  const router = Router();

  router.post(
    '/file',
    extractUserId,
    upload.single('file'),
    fileValidationMiddleware,
    async (req: UserIdRequest, res: Response, next: NextFunction) => {
      try {
        const file = req.file!;
        const result = await analyzeFileUseCase.execute({
          fileBuffer: file.buffer,
          fileName: file.originalname,
          userId: req.userId!,
        });
        res.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },
  );

  return router;
}
