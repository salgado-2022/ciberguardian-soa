import type { NotificationSubscription } from '@ciberguardian/domain';
import type { INotificationSubscriptionRepository } from '@ciberguardian/domain';

/**
 * Caso de uso para listar las suscripciones activas de un usuario.
 *
 * Validates: Requirements 9.3
 */
export class GetSubscriptionsUseCase {
  constructor(
    private readonly subscriptionRepository: INotificationSubscriptionRepository,
  ) {}

  /**
   * Obtiene todas las suscripciones activas del usuario.
   * @param userId ID del usuario autenticado.
   * @returns Lista de suscripciones activas.
   */
  async execute(userId: string): Promise<NotificationSubscription[]> {
    return this.subscriptionRepository.findByUserId(userId);
  }
}
