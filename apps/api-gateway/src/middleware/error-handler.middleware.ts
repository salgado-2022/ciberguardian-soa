import type { Request, Response, NextFunction } from 'express';
import { createLogger } from '@ciberguardian/shared-utils';

const logger = createLogger('api-gateway');

/**
 * Middleware centralizado de manejo de errores del API Gateway.
 * Traduce errores a formato estándar { error: { code, message } } en español.
 */
export function gatewayErrorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  logger.error({ err }, 'Error en API Gateway');

  // Errores de axios (proxy)
  if (isAxiosError(err)) {
    const status = (err as any).response?.status;
    if (status) {
      // Reenviar la respuesta del servicio backend tal cual
      const data = (err as any).response?.data;
      res.status(status).json(data ?? {
        error: {
          code: 'SERVICE_ERROR',
          message: 'Error en el servicio destino.',
        },
      });
      return;
    }

    // Sin respuesta del backend (timeout, conexión rechazada, etc.)
    res.status(503).json({
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'El servicio no está disponible temporalmente.',
      },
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

function isAxiosError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'isAxiosError' in err;
}
