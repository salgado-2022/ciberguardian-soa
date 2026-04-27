import { DomainError } from '@ciberguardian/shared-utils';

/**
 * Error lanzado cuando la URL proporcionada no es válida.
 */
export class InvalidUrlError extends DomainError {
  readonly code = 'INVALID_URL' as const;
  readonly httpStatus = 400 as const;

  constructor() {
    super('La URL proporcionada no es válida. Debe comenzar con http:// o https://.');
  }
}
