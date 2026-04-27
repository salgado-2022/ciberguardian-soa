import { Router, type Request, type Response, type NextFunction } from 'express';
import type { ThreatType } from '@ciberguardian/shared-types';
import type { GetArticlesUseCase } from '../../application/use-cases/get-articles.use-case.js';
import type { GetArticleByIdUseCase } from '../../application/use-cases/get-article-by-id.use-case.js';

const VALID_THREAT_TYPES = new Set<string>([
  'phishing', 'malware', 'ransomware', 'qrishing', 'vishing', 'clean',
]);

/**
 * Crea el router Express para los endpoints de contenido educativo.
 * Todos los endpoints son públicos (sin autenticación).
 *
 * Validates: Requirements 10.1, 10.2, 10.3, 10.5, 14.1, 14.2
 */
export function createContentRouter(
  getArticlesUseCase: GetArticlesUseCase,
  getArticleByIdUseCase: GetArticleByIdUseCase,
): Router {
  const router = Router();

  /**
   * GET /articles
   * Lista artículos educativos con paginación y filtro opcional por threatType.
   * Query params: page (default 1), limit (default 10), threatType (opcional).
   */
  router.get('/articles', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string, 10) || 10));
      const threatTypeParam = req.query.threatType as string | undefined;

      let threatType: ThreatType | undefined;
      if (threatTypeParam) {
        if (!VALID_THREAT_TYPES.has(threatTypeParam)) {
          res.status(400).json({
            error: {
              code: 'INVALID_THREAT_TYPE',
              message: `Tipo de amenaza no válido. Valores permitidos: ${[...VALID_THREAT_TYPES].join(', ')}`,
            },
          });
          return;
        }
        threatType = threatTypeParam as ThreatType;
      }

      const result = await getArticlesUseCase.execute(page, limit, threatType);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  /**
   * GET /articles/:id
   * Obtiene un artículo educativo completo por su ID.
   * Retorna 404 si el artículo no existe.
   */
  router.get('/articles/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const article = await getArticleByIdUseCase.execute(req.params.id as string);

      if (!article) {
        res.status(404).json({
          error: {
            code: 'ARTICLE_NOT_FOUND',
            message: 'El artículo solicitado no fue encontrado.',
          },
        });
        return;
      }

      res.json(article);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
