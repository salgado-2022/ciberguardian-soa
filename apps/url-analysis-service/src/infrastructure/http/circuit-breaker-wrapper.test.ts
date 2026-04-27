import { InMemoryCache } from '@ciberguardian/shared-utils';
import { IVirusTotalClient, VirusTotalResult } from './virustotal-client.interface';
import { CircuitBreakerWrapper } from './circuit-breaker-wrapper';
import { VirusTotalUnavailableError } from '../../domain/errors/virustotal-unavailable.error';

/** Resultado de prueba reutilizable. */
const SAFE_RESULT: VirusTotalResult = { positives: 0, total: 70, threatType: 'clean' };
const DANGEROUS_RESULT: VirusTotalResult = { positives: 47, total: 70, threatType: 'malware' };

/** Crea un mock de IVirusTotalClient. */
function createMockClient(): jest.Mocked<IVirusTotalClient> {
  return {
    analyzeUrl: jest.fn(),
    analyzeFile: jest.fn(),
  };
}

describe('CircuitBreakerWrapper', () => {
  let mockClient: jest.Mocked<IVirusTotalClient>;
  let cache: InMemoryCache<VirusTotalResult>;
  let wrapper: CircuitBreakerWrapper;

  beforeEach(() => {
    mockClient = createMockClient();
    cache = new InMemoryCache<VirusTotalResult>(86_400_000);
    wrapper = new CircuitBreakerWrapper(mockClient, cache);
  });

  describe('analyzeUrl — circuito cerrado', () => {
    it('delega al cliente real y retorna el resultado', async () => {
      mockClient.analyzeUrl.mockResolvedValue(SAFE_RESULT);

      const result = await wrapper.analyzeUrl('https://example.com');

      expect(result).toEqual(SAFE_RESULT);
      expect(mockClient.analyzeUrl).toHaveBeenCalledWith('https://example.com');
    });

    it('almacena el resultado en caché tras éxito', async () => {
      mockClient.analyzeUrl.mockResolvedValue(DANGEROUS_RESULT);

      await wrapper.analyzeUrl('https://malware.com');

      expect(cache.get('https://malware.com')).toEqual(DANGEROUS_RESULT);
    });
  });

  describe('analyzeFile — circuito cerrado', () => {
    it('delega al cliente real y retorna el resultado', async () => {
      mockClient.analyzeFile.mockResolvedValue(SAFE_RESULT);

      const result = await wrapper.analyzeFile('abc123hash');

      expect(result).toEqual(SAFE_RESULT);
      expect(mockClient.analyzeFile).toHaveBeenCalledWith('abc123hash');
    });

    it('almacena el resultado en caché tras éxito', async () => {
      mockClient.analyzeFile.mockResolvedValue(SAFE_RESULT);

      await wrapper.analyzeFile('abc123hash');

      expect(cache.get('abc123hash')).toEqual(SAFE_RESULT);
    });
  });

  describe('fallback — circuito abierto', () => {
    it('retorna resultado desde caché cuando el circuito está abierto', async () => {
      // Arrange: pre-poblar caché
      cache.set('https://cached-url.com', SAFE_RESULT);

      // Forzar apertura del circuito con fallos consecutivos
      mockClient.analyzeUrl.mockRejectedValue(new Error('timeout'));
      for (let i = 0; i < 6; i++) {
        try { await wrapper.analyzeUrl('https://fail.com'); } catch { /* esperado */ }
      }

      // Act: consultar URL que sí está en caché
      const result = await wrapper.analyzeUrl('https://cached-url.com');

      // Assert
      expect(result).toEqual(SAFE_RESULT);
    });

    it('lanza VirusTotalUnavailableError cuando no hay caché', async () => {
      // Forzar apertura del circuito
      mockClient.analyzeUrl.mockRejectedValue(new Error('timeout'));
      for (let i = 0; i < 6; i++) {
        try { await wrapper.analyzeUrl('https://fail.com'); } catch { /* esperado */ }
      }

      // Act & Assert: URL sin caché → error 503
      await expect(wrapper.analyzeUrl('https://no-cache.com'))
        .rejects.toThrow(VirusTotalUnavailableError);
    });
  });

  describe('getState', () => {
    it('retorna "closed" cuando el circuito está cerrado', () => {
      expect(wrapper.getState()).toBe('closed');
    });

    it('retorna "open" después de suficientes fallos', async () => {
      mockClient.analyzeUrl.mockRejectedValue(new Error('timeout'));
      for (let i = 0; i < 6; i++) {
        try { await wrapper.analyzeUrl('https://fail.com'); } catch { /* esperado */ }
      }

      expect(wrapper.getState()).toBe('open');
    });
  });
});
