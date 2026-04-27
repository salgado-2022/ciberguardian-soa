/**
 * Construye la respuesta del endpoint /health.
 * Retorna status "ok", nombre del servicio, timestamp ISO 8601 y extras opcionales.
 */
export function buildHealthResponse(
  serviceName: string,
  extras?: Record<string, unknown>,
): Record<string, unknown> {
  return {
    status: 'ok',
    service: serviceName,
    timestamp: new Date().toISOString(),
    ...extras,
  };
}

/**
 * Construye la respuesta del endpoint /ready.
 * Retorna "ready" si todos los checks son true, "not_ready" en caso contrario.
 */
export function buildReadyResponse(
  serviceName: string,
  checks: Record<string, boolean>,
): Record<string, unknown> {
  const allReady = Object.values(checks).every(Boolean);
  return {
    status: allReady ? 'ready' : 'not_ready',
    service: serviceName,
    checks,
    timestamp: new Date().toISOString(),
  };
}
