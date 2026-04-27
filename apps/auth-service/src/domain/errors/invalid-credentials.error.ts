import { DomainError } from '@ciberguardian/shared-utils';

/**
 * Error lanzado cuando las credenciales de login son incorrectas.
 */
export class InvalidCredentialsError extends DomainError {
  readonly code = 'INVALID_CREDENTIALS' as const;
  readonly httpStatus = 401 as const;

  constructor() {
    super('Credenciales inválidas. Verifica tu email y contraseña.');
  }
}
