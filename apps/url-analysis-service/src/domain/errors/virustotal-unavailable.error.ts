import { DomainError } from '@ciberguardian/shared-utils';

/**
 * Error lanzado cuando el servicio de VirusTotal no está disponible
 * (Circuit Breaker abierto y sin resultado en caché).
 */
export class VirusTotalUnavailableError extends DomainError {
  readonly code = 'VIRUSTOTAL_UNAVAILABLE' as const;
  readonly httpStatus = 503 as const;

  constructor() {
    super('El servicio de verificación no está disponible temporalmente. Intenta de nuevo en unos minutos.');
  }
}
