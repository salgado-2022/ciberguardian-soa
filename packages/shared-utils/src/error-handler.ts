import type { Request, Response, NextFunction } from 'express';
import { DomainError } from './domain-error.js';

/**
 * Middleware Express centralizado para manejo de errores.
 * Traduce DomainError a formato estándar { error: { code, message } }.
 * Errores inesperados retornan 500 con mensaje genérico en español.
 */
export function errorHandlerMiddleware(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof DomainError) {
    res.status(err.httpStatus).json({
      error: { code: err.code, message: err.message },
    });
    return;
  }

  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Ha ocurrido un error interno. Intenta de nuevo más tarde.',
    },
  });
}
