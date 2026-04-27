import CircuitBreaker from 'opossum';
import { InMemoryCache } from '@ciberguardian/shared-utils';
import { IVirusTotalClient, VirusTotalResult } from './virustotal-client.interface';
import { VirusTotalUnavailableError } from '../../domain/errors/virustotal-unavailable.error';

/**
 * Configuración estándar del Circuit Breaker para VirusTotal.
 * Validates: Requirements 4.1, 4.2, 4.5
 */
const CIRCUIT_BREAKER_CONFIG: CircuitBreaker.Options = {
  timeout: 5000,
  errorThresholdPercentage: 50,
  resetTimeout: 60000,
  rollingCountTimeout: 30000,
  rollingCountBuckets: 10,
  volumeThreshold: 5,
};

/** Estado del circuito expuesto al endpoint /health. */
export type CircuitState = 'closed' | 'open' | 'halfOpen';

/**
 * Envuelve un IVirusTotalClient con un Circuit Breaker (opossum).
 *
 * - Circuito CERRADO: las llamadas pasan directo al cliente.
 * - Circuito ABIERTO: se consulta la caché como fallback.
 *   Si no hay caché, se lanza VirusTotalUnavailableError (HTTP 503).
 * - Circuito SEMIABIERTO: se permiten solicitudes de prueba.
 *
 * Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7
 */
export class CircuitBreakerWrapper implements IVirusTotalClient {
  private readonly urlBreaker: CircuitBreaker<[string], VirusTotalResult>;
  private readonly fileBreaker: CircuitBreaker<[string], VirusTotalResult>;

  constructor(
    private readonly client: IVirusTotalClient,
    private readonly cache: InMemoryCache<VirusTotalResult>,
  ) {
    this.urlBreaker = new CircuitBreaker(
      (url: string) => this.client.analyzeUrl(url),
      CIRCUIT_BREAKER_CONFIG,
    );

    this.fileBreaker = new CircuitBreaker(
      (hash: string) => this.client.analyzeFile(hash),
      CIRCUIT_BREAKER_CONFIG,
    );

    // Registrar fallback: consultar caché, si no hay → error 503
    this.urlBreaker.fallback((url: string) => this.fallback(url));
    this.fileBreaker.fallback((hash: string) => this.fallback(hash));
  }

  /**
   * Analiza una URL a través del Circuit Breaker.
   * Si el circuito está cerrado, llama al cliente real y cachea el resultado.
   * Si el circuito está abierto, el fallback consulta la caché.
   */
  async analyzeUrl(url: string): Promise<VirusTotalResult> {
    const result = await this.urlBreaker.fire(url);
    // Almacenar en caché tras éxito (solo si el circuito estaba cerrado/semiabierto)
    this.cache.set(url, result);
    return result;
  }

  /**
   * Analiza un archivo por hash a través del Circuit Breaker.
   * Mismo patrón que analyzeUrl.
   */
  async analyzeFile(fileHash: string): Promise<VirusTotalResult> {
    const result = await this.fileBreaker.fire(fileHash);
    this.cache.set(fileHash, result);
    return result;
  }

  /**
   * Retorna el estado actual del circuito para el endpoint /health.
   * Usa el breaker de URLs como referencia (ambos comparten la misma config).
   * Validates: Requirements 4.7
   */
  getState(): CircuitState {
    if (this.urlBreaker.halfOpen) return 'halfOpen';
    if (this.urlBreaker.opened) return 'open';
    return 'closed';
  }

  /**
   * Fallback invocado por opossum cuando el circuito está abierto.
   * Consulta la caché; si no hay resultado, lanza VirusTotalUnavailableError.
   * Validates: Requirements 4.3, 4.4
   */
  private fallback(key: string): VirusTotalResult {
    const cached = this.cache.get(key);
    if (cached) return cached;
    throw new VirusTotalUnavailableError();
  }
}
