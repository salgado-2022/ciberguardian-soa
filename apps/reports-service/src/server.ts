import express, { type Express } from 'express';
import {
  buildHealthResponse,
  buildReadyResponse,
  errorHandlerMiddleware,
} from '@ciberguardian/shared-utils';
import { getDatabase } from './infrastructure/persistence/database.js';
import { SqliteReportRepository } from './infrastructure/persistence/sqlite-report-repository.js';
import { CreateReportUseCase } from './application/use-cases/create-report.use-case.js';
import { GetHeatmapUseCase } from './application/use-cases/get-heatmap.use-case.js';
import { GetRecentReportsUseCase } from './application/use-cases/get-recent-reports.use-case.js';
import { createReportsRouter } from './interface/rest/reports.controller.js';

/**
 * Crea y configura la aplicación Express del Reports Service.
 * Instancia todas las dependencias (repository, use cases),
 * monta el router de reportes comunitarios y configura middleware de errores.
 *
 * Validates: Requirements 8.1, 8.3, 8.4, 14.1, 14.2
 */
export function createApp(): Express {
  const app = express();

  app.use(express.json());

  // Health / Ready
  app.get('/health', (_req, res) => {
    res.json(buildHealthResponse('reports-service'));
  });

  app.get('/ready', (_req, res) => {
    res.json(buildReadyResponse('reports-service', { database: true }));
  });

  // --- Dependency wiring ---
  const db = getDatabase();

  const reportRepository = new SqliteReportRepository(db);
  const createReportUseCase = new CreateReportUseCase(reportRepository);
  const getHeatmapUseCase = new GetHeatmapUseCase(reportRepository);
  const getRecentReportsUseCase = new GetRecentReportsUseCase(reportRepository);

  // --- Reports routes ---
  const reportsRouter = createReportsRouter(
    createReportUseCase,
    getHeatmapUseCase,
    getRecentReportsUseCase,
  );
  app.use('/api/v1', reportsRouter);

  // Error handler (must be last)
  app.use(errorHandlerMiddleware);

  return app;
}
