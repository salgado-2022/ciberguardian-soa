import { Router, type Request, type Response, type NextFunction } from 'express';
import type { SubscribeUseCase } from '../../application/use-cases/subscribe.use-case.js';
import type { UnsubscribeUseCase } from '../../application/use-cases/unsubscribe.use-case.js';
import type { GetSubscriptionsUseCase } from '../../application/use-cases/get-subscriptions.use-case.js';
import type { CheckSubscriptionsUseCase } from '../../application/use-cases/check-subscriptions.use-case.js';
import type { GetAlertsUseCase } from '../../application/use-cases/get-alerts.use-case.js';

/**
 * Crea el router Express para los endpoints de notificaciones.
 * POST /notifications/subscribe y DELETE /notifications/subscribe/:analysisId requieren x-user-id.
 * GET /notifications/subscriptions y GET /notifications/alerts requieren x-user-id.
 * POST /notifications/check es un endpoint interno.
 *
 * Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.6
 */
export function createNotificationsRouter(
  subscribeUseCase: SubscribeUseCase,
  unsubscribeUseCase: UnsubscribeUseCase,
  getSubscriptionsUseCase: GetSubscriptionsUseCase,
  checkSubscriptionsUseCase: CheckSubscriptionsUseCase,
  getAlertsUseCase: GetAlertsUseCase,
): Router {
  const router = Router();

  /**
   * POST /notifications/subscribe
   * Suscribe al usuario a notificaciones de cambio de riesgo de un análisis.
   * Requiere header x-user-id con el ID del usuario autenticado.
   */
  router.post(
    '/notifications/subscribe',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userId = req.headers['x-user-id'] as string | undefined;
        if (!userId) {
          res.status(401).json({
            error: {
              code: 'UNAUTHORIZED',
              message: 'Se requiere autenticación para suscribirse a notificaciones.',
            },
          });
          return;
        }

        const subscription = await subscribeUseCase.execute(req.body, userId);
        res.status(201).json(subscription);
      } catch (error) {
        next(error);
      }
    },
  );

  /**
   * DELETE /notifications/subscribe/:analysisId
   * Cancela la suscripción a notificaciones de un análisis.
   * Requiere header x-user-id con el ID del usuario autenticado.
   */
  router.delete(
    '/notifications/subscribe/:analysisId',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userId = req.headers['x-user-id'] as string | undefined;
        if (!userId) {
          res.status(401).json({
            error: {
              code: 'UNAUTHORIZED',
              message: 'Se requiere autenticación para cancelar la suscripción.',
            },
          });
          return;
        }

        await unsubscribeUseCase.execute(userId, req.params.analysisId as string);
        res.status(204).send();
      } catch (error) {
        next(error);
      }
    },
  );

  /**
   * GET /notifications/subscriptions
   * Lista las suscripciones activas del usuario.
   * Requiere header x-user-id con el ID del usuario autenticado.
   */
  router.get(
    '/notifications/subscriptions',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userId = req.headers['x-user-id'] as string | undefined;
        if (!userId) {
          res.status(401).json({
            error: {
              code: 'UNAUTHORIZED',
              message: 'Se requiere autenticación para ver las suscripciones.',
            },
          });
          return;
        }

        const subscriptions = await getSubscriptionsUseCase.execute(userId);
        res.json(subscriptions);
      } catch (error) {
        next(error);
      }
    },
  );

  /**
   * POST /notifications/check
   * Endpoint interno para verificar cambios de riesgo en URLs suscritas.
   * No requiere autenticación (invocado por cron o servicio interno).
   */
  router.post(
    '/notifications/check',
    async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await checkSubscriptionsUseCase.execute();
        res.json(result);
      } catch (error) {
        next(error);
      }
    },
  );

  /**
   * GET /notifications/alerts
   * Lista las alertas pendientes del usuario.
   * Requiere header x-user-id con el ID del usuario autenticado.
   */
  router.get(
    '/notifications/alerts',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const userId = req.headers['x-user-id'] as string | undefined;
        if (!userId) {
          res.status(401).json({
            error: {
              code: 'UNAUTHORIZED',
              message: 'Se requiere autenticación para ver las alertas.',
            },
          });
          return;
        }

        const alerts = await getAlertsUseCase.execute(userId);
        res.json(alerts);
      } catch (error) {
        next(error);
      }
    },
  );

  return router;
}
