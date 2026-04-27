import pino from 'pino';

/**
 * Crea una instancia de logger pino configurada para el servicio indicado.
 * En desarrollo (NODE_ENV=development) usa pino-pretty para formato legible.
 */
export function createLogger(serviceName: string): pino.Logger {
  const isDev = process.env.NODE_ENV === 'development';

  const transport = isDev
    ? { target: 'pino-pretty', options: { colorize: true } }
    : undefined;

  return pino({
    name: serviceName,
    level: process.env.LOG_LEVEL ?? (isDev ? 'debug' : 'info'),
    ...(transport ? { transport } : {}),
  });
}
