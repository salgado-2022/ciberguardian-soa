import { DomainError } from '@ciberguardian/shared-utils';

/**
 * Error lanzado cuando se intenta registrar un email que ya existe.
 */
export class EmailAlreadyExistsError extends DomainError {
  readonly code = 'EMAIL_ALREADY_EXISTS' as const;
  readonly httpStatus = 409 as const;

  constructor() {
    super('Ya existe una cuenta registrada con este email.');
  }
}
