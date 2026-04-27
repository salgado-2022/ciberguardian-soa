import type { NotificationAlert } from '@ciberguardian/domain';
import type { INotificationAlertRepository } from '@ciberguardian/domain';

/**
 * Caso de uso para listar las alertas pendientes de un usuario.
 *
 * Validates: Requirements 9.6
 */
export class GetAlertsUseCase {
  constructor(
    private readonly alertRepository: INotificationAlertRepository,
  ) {}

  /**
   * Obtiene todas las alertas del usuario, ordenadas por fecha descendente.
   * @param userId ID del usuario autenticado.
   * @returns Lista de alertas del usuario.
   */
  async execute(userId: string): Promise<NotificationAlert[]> {
    return this.alertRepository.findByUserId(userId);
  }
}
