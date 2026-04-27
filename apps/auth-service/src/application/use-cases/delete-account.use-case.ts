import type { IUserRepository } from '@ciberguardian/domain';

/**
 * Caso de uso de eliminación de cuenta (derecho al olvido).
 * Elimina todos los datos personales del usuario según Ley 1581/RGPD.
 */
export class DeleteAccountUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  /**
   * Elimina la cuenta y datos personales del usuario.
   * @param userId ID del usuario a eliminar.
   */
  async execute(userId: string): Promise<void> {
    await this.userRepository.delete(userId);
  }
}
