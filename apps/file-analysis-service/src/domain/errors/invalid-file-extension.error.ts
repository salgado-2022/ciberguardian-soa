import { DomainError } from '@ciberguardian/shared-utils';

/**
 * Error lanzado cuando el archivo tiene una extensión no permitida.
 * Extensiones válidas: PDF, DOCX, APK, EXE, ZIP.
 */
export class InvalidFileExtensionError extends DomainError {
  readonly code = 'INVALID_FILE_EXTENSION' as const;
  readonly httpStatus = 400 as const;

  constructor() {
    super('Tipo de archivo no permitido. Extensiones válidas: PDF, DOCX, APK, EXE, ZIP.');
  }
}
