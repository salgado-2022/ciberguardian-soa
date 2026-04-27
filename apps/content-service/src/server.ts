import express, { type Express } from 'express';
import {
  buildHealthResponse,
  buildReadyResponse,
  errorHandlerMiddleware,
} from '@ciberguardian/shared-utils';
import { getDatabase } from './infrastructure/persistence/database.js';
import { seedArticles } from './infrastructure/persistence/seed-articles.js';
import { SqliteContentRepository } from './infrastructure/persistence/sqlite-content-repository.js';
import { GetArticlesUseCase } from './application/use-cases/get-articles.use-case.js';
import { GetArticleByIdUseCase } from './application/use-cases/get-article-by-id.use-case.js';
import { createContentRouter } from './interface/rest/content.controller.js';

/**
 * Crea y configura la aplicación Express del Content Service.
 * Instancia todas las dependencias (repository, use cases),
 * monta el router de contenido educativo y configura middleware de errores.
 *
 * Validates: Requirements 10.1, 10.2, 10.3, 10.5, 14.1, 14.2
 */
export function createApp(): Express {
  const app = express();

  app.use(express.json());

  // Health / Ready
  app.get('/health', (_req, res) => {
    res.json(buildHealthResponse('content-service'));
  });

  app.get('/ready', (_req, res) => {
    res.json(buildReadyResponse('content-service', { database: true }));
  });

  // --- Dependency wiring ---
  const db = getDatabase();
  seedArticles(db);

  const contentRepository = new SqliteContentRepository(db);
  const getArticlesUseCase = new GetArticlesUseCase(contentRepository);
  const getArticleByIdUseCase = new GetArticleByIdUseCase(contentRepository);

  // --- Content routes ---
  const contentRouter = createContentRouter(getArticlesUseCase, getArticleByIdUseCase);
  app.use('/api/v1/content', contentRouter);

  // Error handler (must be last)
  app.use(errorHandlerMiddleware);

  return app;
}
