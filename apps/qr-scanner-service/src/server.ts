import express, { type Express } from 'express';
import {
  buildHealthResponse,
  buildReadyResponse,
  errorHandlerMiddleware,
} from '@ciberguardian/shared-utils';
import { UrlAnalysisClient } from './infrastructure/http/url-analysis-client.js';
import { AnalyzeQrUseCase } from './application/use-cases/analyze-qr.use-case.js';
import { createQrRouter } from './interface/rest/qr.controller.js';
import { config } from './config/env.js';

/**
 * Crea y configura la aplicación Express del QR Scanner Service.
 * Instancia todas las dependencias, monta el router de análisis QR
 * y configura los endpoints de health/ready y el middleware de errores.
 *
 * Validates: Requirements 6.1, 14.1, 14.2
 */
export function createApp(): Express {
  const app = express();

  app.use(express.json());

  // --- Dependency wiring ---
  const urlAnalysisClient = new UrlAnalysisClient(config.URL_ANALYSIS_SERVICE_URL);
  const analyzeQrUseCase = new AnalyzeQrUseCase(urlAnalysisClient);

  // Health / Ready
  app.get('/health', (_req, res) => {
    res.json(buildHealthResponse('qr-scanner-service'));
  });

  app.get('/ready', (_req, res) => {
    res.json(buildReadyResponse('qr-scanner-service', { urlAnalysisService: true }));
  });

  // --- QR analysis routes ---
  const qrRouter = createQrRouter(analyzeQrUseCase);
  app.use('/api/v1/analysis', qrRouter);

  // Error handler (must be last)
  app.use(errorHandlerMiddleware);

  return app;
}
