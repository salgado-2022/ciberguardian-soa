import { DomainError } from '@ciberguardian/shared-utils';

/**
 * Error lanzado cuando el análisis especificado no existe.
 *
 * Validates: Requirements 9.1
 */
export class AnalysisNotFoundError extends DomainError {
  readonly code = 'ANALYSIS_NOT_FOUND';
  readonly httpStatus = 404;

  constructor() {
    super('El análisis especificado no existe.');
  }
}
