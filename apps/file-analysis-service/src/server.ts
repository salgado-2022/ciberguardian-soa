import express, { type Express } from 'express';
import {
  InMemoryCache,
  buildHealthResponse,
  buildReadyResponse,
  errorHandlerMiddleware,
} from '@ciberguardian/shared-utils';
import type { VirusTotalResult } from './infrastructure/http/virustotal-client.interface';
import { CircuitBreakerWrapper } from './infrastructure/http/circuit-breaker-wrapper';
import { createVirusTotalClient } from './infrastructure/http/virustotal-client.factory';
import { getDatabase } from './infrastructure/persistence/database';
import { SqliteFileAnalysisRepository } from './infrastructure/persistence/sqlite-file-analysis-repository';
import { AnalyzeFileUseCase } from './application/use-cases/analyze-file.use-case';
import { createFileAnalysisRouter } from './interface/rest/file-analysis.controller';

/** TTL por defecto de la caché: 24 horas. */
const CACHE_TTL_MS = 86_400_000;

/** Opciones para crear la aplicación Express. */
export interface CreateAppOptions {
  circuitBreaker?: CircuitBreakerWrapper;
}

/**
 * Crea y configura la aplicación Express del File Analysis Service.
 * Instancia todas las dependencias, monta el router de análisis de archivos
 * y configura los endpoints de health/ready y el middleware de errores.
 *
 * Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 14.1, 14.2
 */
export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();

  app.use(express.json());

  // --- Dependency wiring ---
  const db = getDatabase();
  const vtCache = new InMemoryCache<VirusTotalResult>(CACHE_TTL_MS);
  const analysisCache = new InMemoryCache(CACHE_TTL_MS);
  const repository = new SqliteFileAnalysisRepository(db, analysisCache, CACHE_TTL_MS);
  const vtClient = createVirusTotalClient();
  const circuitBreaker = options.circuitBreaker ?? new CircuitBreakerWrapper(vtClient, vtCache);

  const analyzeFileUseCase = new AnalyzeFileUseCase(repository, circuitBreaker);

  // Health / Ready — incluye estado del Circuit Breaker
  app.get('/health', (_req, res) => {
    const extras: Record<string, unknown> = {
      circuitBreaker: circuitBreaker.getState(),
    };
    res.json(buildHealthResponse('file-analysis-service', extras));
  });

  app.get('/ready', (_req, res) => {
    res.json(buildReadyResponse('file-analysis-service', { database: true, cache: true }));
  });

  // --- File analysis routes ---
  const fileAnalysisRouter = createFileAnalysisRouter(analyzeFileUseCase);
  app.use('/api/v1/analysis', fileAnalysisRouter);

  // Error handler (must be last)
  app.use(errorHandlerMiddleware);

  return app;
}
