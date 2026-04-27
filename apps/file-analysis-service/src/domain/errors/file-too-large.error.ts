import { DomainError } from '@ciberguardian/shared-utils';

/**
 * Error lanzado cuando el archivo excede el tamaño máximo permitido (32 MB).
 */
export class FileTooLargeError extends DomainError {
  readonly code = 'FILE_TOO_LARGE' as const;
  readonly httpStatus = 400 as const;

  constructor() {
    super('El archivo excede el tamaño máximo permitido de 32 MB.');
  }
}
