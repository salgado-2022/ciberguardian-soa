import express, { type Express } from 'express';
import {
  InMemoryCache,
  buildHealthResponse,
  buildReadyResponse,
  errorHandlerMiddleware,
} from '@ciberguardian/shared-utils';
import type { VirusTotalResult } from './infrastructure/http/virustotal-client.interface.js';
import { CircuitBreakerWrapper } from './infrastructure/http/circuit-breaker-wrapper.js';
import { createVirusTotalClient } from './infrastructure/http/virustotal-client.factory.js';
import { getDatabase } from './infrastructure/persistence/database.js';
import { SqliteUrlAnalysisRepository } from './infrastructure/persistence/sqlite-url-analysis-repository.js';
import { AnalyzeUrlUseCase } from './application/use-cases/analyze-url.use-case.js';
import { GetAnalysisHistoryUseCase } from './application/use-cases/get-analysis-history.use-case.js';
import { createAnalysisRouter } from './interface/rest/analysis.controller.js';
import { config } from './config/env.js';

/** Opciones para crear la aplicación Express. */
export interface CreateAppOptions {
  circuitBreaker?: CircuitBreakerWrapper;
}

/**
 * Crea y configura la aplicación Express del URL Analysis Service.
 * Instancia todas las dependencias, monta el router de análisis
 * y configura los endpoints de health/ready y el middleware de errores.
 *
 * Validates: Requirements 3.1, 3.5, 3.6, 7.1, 11.4, 14.1, 14.2
 */
export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();

  app.use(express.json());

  // --- Dependency wiring ---
  const db = getDatabase();
  const cache = new InMemoryCache<VirusTotalResult>(config.CACHE_TTL_MS);
  const repository = new SqliteUrlAnalysisRepository(db, new InMemoryCache(config.CACHE_TTL_MS), config.CACHE_TTL_MS);
  const vtClient = createVirusTotalClient();
  const circuitBreaker = options.circuitBreaker ?? new CircuitBreakerWrapper(vtClient, cache);

  const analyzeUrlUseCase = new AnalyzeUrlUseCase(repository, circuitBreaker);
  const getAnalysisHistoryUseCase = new GetAnalysisHistoryUseCase(repository);

  // Health / Ready — incluye estado del Circuit Breaker
  app.get('/health', (_req, res) => {
    const extras: Record<string, unknown> = {
      circuitBreaker: circuitBreaker.getState(),
    };
    res.json(buildHealthResponse('url-analysis-service', extras));
  });

  app.get('/ready', (_req, res) => {
    res.json(buildReadyResponse('url-analysis-service', { database: true, cache: true }));
  });

  // --- Analysis routes ---
  const analysisRouter = createAnalysisRouter(analyzeUrlUseCase, getAnalysisHistoryUseCase);
  app.use('/api/v1/analysis', analysisRouter);

  // Error handler (must be last)
  app.use(errorHandlerMiddleware);

  return app;
}
