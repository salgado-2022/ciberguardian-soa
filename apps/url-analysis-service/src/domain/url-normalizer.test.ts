import { validateAndNormalizeUrl } from './url-normalizer';
import { InvalidUrlError } from './errors/invalid-url.error';

describe('UrlNormalizer', () => {
  describe('validación de protocolo', () => {
    it('acepta URLs con https://', () => {
      const result = validateAndNormalizeUrl('https://example.com');
      expect(result).toContain('https://');
    });

    it('acepta URLs con http://', () => {
      const result = validateAndNormalizeUrl('http://example.com');
      expect(result).toContain('http://');
    });

    it('lanza InvalidUrlError para URLs sin protocolo', () => {
      expect(() => validateAndNormalizeUrl('example.com')).toThrow(InvalidUrlError);
    });

    it('lanza InvalidUrlError para URLs con ftp://', () => {
      expect(() => validateAndNormalizeUrl('ftp://example.com')).toThrow(InvalidUrlError);
    });

    it('lanza InvalidUrlError para cadenas vacías', () => {
      expect(() => validateAndNormalizeUrl('')).toThrow(InvalidUrlError);
    });
  });

  describe('normalización', () => {
    it('convierte el host a minúsculas', () => {
      const result = validateAndNormalizeUrl('https://EXAMPLE.COM/path');
      expect(result).toBe('https://example.com/path');
    });

    it('elimina fragmentos (#)', () => {
      const result = validateAndNormalizeUrl('https://example.com/page#section');
      expect(result).toBe('https://example.com/page');
    });

    it('ordena query params alfabéticamente', () => {
      const result = validateAndNormalizeUrl('https://example.com?z=1&a=2');
      expect(result).toBe('https://example.com/?a=2&z=1');
    });

    it('es idempotente — normalizar dos veces da el mismo resultado', () => {
      const url = 'https://EXAMPLE.COM/path?b=2&a=1#frag';
      const first = validateAndNormalizeUrl(url);
      const second = validateAndNormalizeUrl(first);
      expect(first).toBe(second);
    });
  });
});
