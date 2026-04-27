import { DomainError } from '@ciberguardian/shared-utils';

/**
 * Error lanzado cuando el contenido del QR no contiene una URL válida.
 */
export class InvalidQrContentError extends DomainError {
  readonly code = 'INVALID_QR_CONTENT' as const;
  readonly httpStatus = 400 as const;

  constructor() {
    super('El código QR no contiene una URL válida para analizar.');
  }
}
