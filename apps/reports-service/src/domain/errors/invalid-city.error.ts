import { DomainError } from '@ciberguardian/shared-utils';

/**
 * Error lanzado cuando la ciudad proporcionada no es válida.
 * Ciudades disponibles: Bogotá, Medellín, Cali, Barranquilla, Bucaramanga.
 */
export class InvalidCityError extends DomainError {
  readonly code = 'INVALID_CITY' as const;
  readonly httpStatus = 400 as const;

  constructor() {
    super(
      'La ciudad proporcionada no es válida. Ciudades disponibles: Bogotá, Medellín, Cali, Barranquilla, Bucaramanga.',
    );
  }
}
