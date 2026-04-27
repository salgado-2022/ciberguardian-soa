import express, { type Express } from 'express';
import {
  buildHealthResponse,
  buildReadyResponse,
  errorHandlerMiddleware,
} from '@ciberguardian/shared-utils';
import { getDatabase } from './infrastructure/persistence/database.js';
import { SqliteNotificationSubscriptionRepository } from './infrastructure/persistence/sqlite-notification-subscription-repository.js';
import { SqliteNotificationAlertRepository } from './infrastructure/persistence/sqlite-notification-alert-repository.js';
import { UrlAnalysisClient } from './infrastructure/http/url-analysis-client.js';
import { SubscribeUseCase } from './application/use-cases/subscribe.use-case.js';
import { UnsubscribeUseCase } from './application/use-cases/unsubscribe.use-case.js';
import { GetSubscriptionsUseCase } from './application/use-cases/get-subscriptions.use-case.js';
import { CheckSubscriptionsUseCase } from './application/use-cases/check-subscriptions.use-case.js';
import { GetAlertsUseCase } from './application/use-cases/get-alerts.use-case.js';
import { createNotificationsRouter } from './interface/rest/notifications.controller.js';
import { config } from './config/env.js';

/**
 * Crea y configura la aplicación Express del Notifications Service.
 * Instancia todas las dependencias (repositories, clients, use cases),
 * monta el router de notificaciones y configura middleware de errores.
 *
 * Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 14.1, 14.2
 */
export function createApp(): Express {
  const app = express();

  app.use(express.json());

  // Health / Ready
  app.get('/health', (_req, res) => {
    res.json(buildHealthResponse('notifications-service'));
  });

  app.get('/ready', (_req, res) => {
    res.json(buildReadyResponse('notifications-service', { database: true }));
  });

  // --- Dependency wiring ---
  const db = getDatabase();

  const subscriptionRepository = new SqliteNotificationSubscriptionRepository(db);
  const alertRepository = new SqliteNotificationAlertRepository(db);
  const urlAnalysisClient = new UrlAnalysisClient(config.URL_ANALYSIS_SERVICE_URL);

  const subscribeUseCase = new SubscribeUseCase(subscriptionRepository);
  const unsubscribeUseCase = new UnsubscribeUseCase(subscriptionRepository);
  const getSubscriptionsUseCase = new GetSubscriptionsUseCase(subscriptionRepository);
  const checkSubscriptionsUseCase = new CheckSubscriptionsUseCase(
    subscriptionRepository,
    alertRepository,
    urlAnalysisClient,
  );
  const getAlertsUseCase = new GetAlertsUseCase(alertRepository);

  // --- Notifications routes ---
  const notificationsRouter = createNotificationsRouter(
    subscribeUseCase,
    unsubscribeUseCase,
    getSubscriptionsUseCase,
    checkSubscriptionsUseCase,
    getAlertsUseCase,
  );
  app.use('/api/v1', notificationsRouter);

  // Error handler (must be last)
  app.use(errorHandlerMiddleware);

  return app;
}
