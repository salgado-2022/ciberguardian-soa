import { DomainError } from '@ciberguardian/shared-utils';

/**
 * Error lanzado cuando el usuario ya está suscrito a un análisis.
 *
 * Validates: Requirements 9.1
 */
export class AlreadySubscribedError extends DomainError {
  readonly code = 'ALREADY_SUBSCRIBED';
  readonly httpStatus = 409;

  constructor() {
    super('Ya estás suscrito a este análisis.');
  }
}
