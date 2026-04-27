import { DomainError } from '@ciberguardian/shared-utils';

/**
 * Error lanzado cuando el refresh token es inválido o ha expirado.
 */
export class InvalidRefreshTokenError extends DomainError {
  readonly code = 'INVALID_REFRESH_TOKEN' as const;
  readonly httpStatus = 401 as const;

  constructor() {
    super('Tu sesión ha expirado. Inicia sesión nuevamente.');
  }
}
