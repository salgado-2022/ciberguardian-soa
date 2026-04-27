import { errorHandlerMiddleware } from './error-handler';
import { DomainError } from './domain-error';
import type { Request, Response } from 'express';

class NotFoundError extends DomainError {
  readonly code = 'NOT_FOUND';
  readonly httpStatus = 404;
}

function createMockRes() {
  const res: Partial<Response> = {
    status: jest.fn().mockReturnThis() as any,
    json: jest.fn().mockReturnThis() as any,
  };
  return res as Response;
}

describe('errorHandlerMiddleware', () => {
  const req = {} as Request;
  const next = jest.fn();

  it('traduce DomainError a formato estándar con httpStatus correcto', () => {
    const res = createMockRes();
    const err = new NotFoundError('Recurso no encontrado');

    errorHandlerMiddleware(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      error: { code: 'NOT_FOUND', message: 'Recurso no encontrado' },
    });
  });

  it('retorna 500 con mensaje genérico en español para errores inesperados', () => {
    const res = createMockRes();
    const err = new Error('unexpected');

    errorHandlerMiddleware(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Ha ocurrido un error interno. Intenta de nuevo más tarde.',
      },
    });
  });
});
