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

    this.urlBreaker.fallback((url: string) => this.fallback(url));
    this.fileBreaker.fallback((hash: string) => this.fallback(hash));
  }

  async analyzeUrl(url: string): Promise<VirusTotalResult> {
    const result = await this.urlBreaker.fire(url);
    this.cache.set(url, result);
    return result;
  }

  async analyzeFile(fileHash: string): Promise<VirusTotalResult> {
    const result = await this.fileBreaker.fire(fileHash);
    this.cache.set(fileHash, result);
    return result;
  }

  /**
   * Retorna el estado actual del circuito para el endpoint /health.
   */
  getState(): CircuitState {
    if (this.urlBreaker.halfOpen) return 'halfOpen';
    if (this.urlBreaker.opened) return 'open';
    return 'closed';
  }

  /**
   * Fallback invocado cuando el circuito está abierto.
   * Consulta la caché; si no hay resultado, lanza VirusTotalUnavailableError.
   */
  private fallback(key: string): VirusTotalResult {
    const cached = this.cache.get(key);
    if (cached) return cached;
    throw new VirusTotalUnavailableError();
  }
}
