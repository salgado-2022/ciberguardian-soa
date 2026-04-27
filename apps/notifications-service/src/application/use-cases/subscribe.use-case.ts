import { randomUUID } from 'node:crypto';
import { NotificationSubscription } from '@ciberguardian/domain';
import type { INotificationSubscriptionRepository } from '@ciberguardian/domain';
import { SubscribeSchema } from '../schemas/notification.schemas.js';
import { AlreadySubscribedError } from '../../domain/errors/already-subscribed.error.js';
import type { SqliteNotificationSubscriptionRepository } from '../../infrastructure/persistence/sqlite-notification-subscription-repository.js';

/**
 * Caso de uso para suscribirse a notificaciones de cambio de riesgo de un análisis.
 * Valida los datos de entrada con Zod, verifica que no exista duplicado
 * y crea la suscripción.
 *
 * Validates: Requirements 9.1
 */
export class SubscribeUseCase {
  constructor(
    private readonly subscriptionRepository: SqliteNotificationSubscriptionRepository,
  ) {}

  /**
   * Registra una nueva suscripción a notificaciones.
   * @param input Datos de la suscripción (analysisId, url, riskLevel).
   * @param userId ID del usuario autenticado.
   * @returns La suscripción creada.
   * @throws {AlreadySubscribedError} Si ya existe una suscripción para este usuario y análisis.
   */
  async execute(
    input: { analysisId: string; url: string; riskLevel: string },
    userId: string,
  ): Promise<NotificationSubscription> {
    const validated = SubscribeSchema.parse(input);

    // Verificar que no exista duplicado
    const existing = await this.subscriptionRepository.findByUserAndAnalysis(
      userId,
      validated.analysisId,
    );
    if (existing) {
      throw new AlreadySubscribedError();
    }

    const subscription = new NotificationSubscription(
      randomUUID(),
      userId,
      validated.analysisId,
      validated.url,
      validated.riskLevel,
      new Date(),
    );

    return this.subscriptionRepository.subscribe(subscription);
  }
}
