import type { INotificationSubscriptionRepository } from '@ciberguardian/domain';

/**
 * Caso de uso para cancelar una suscripción a notificaciones.
 * Elimina la suscripción por userId y analysisId.
 *
 * Validates: Requirements 9.2
 */
export class UnsubscribeUseCase {
  constructor(
    private readonly subscriptionRepository: INotificationSubscriptionRepository,
  ) {}

  /**
   * Cancela una suscripción a notificaciones.
   * @param userId ID del usuario autenticado.
   * @param analysisId ID del análisis a desuscribir.
   */
  async execute(userId: string, analysisId: string): Promise<void> {
    await this.subscriptionRepository.unsubscribe(userId, analysisId);
  }
}
