/**
 * Clase base abstracta para errores de dominio.
 * Cada error de dominio define un código (UPPERCASE_SNAKE_CASE) y un httpStatus.
 * El errorHandlerMiddleware traduce estos errores a respuestas HTTP estándar.
 */
export abstract class DomainError extends Error {
  abstract readonly code: string;
  abstract readonly httpStatus: number;

  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}
