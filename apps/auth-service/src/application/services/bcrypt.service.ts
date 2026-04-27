import bcrypt from 'bcrypt';

const SALT_ROUNDS = 12;

/**
 * Servicio de hashing de contraseñas con bcrypt.
 * Usa salt=12 según las reglas de seguridad del proyecto.
 */
export class BcryptService {
  /**
   * Genera un hash bcrypt de la contraseña proporcionada.
   * @param password Contraseña en texto plano.
   * @returns Hash bcrypt.
   */
  async hash(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
  }

  /**
   * Compara una contraseña en texto plano con un hash bcrypt.
   * @param password Contraseña en texto plano.
   * @param hash Hash bcrypt almacenado.
   * @returns `true` si coinciden, `false` en caso contrario.
   */
  async compare(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}
