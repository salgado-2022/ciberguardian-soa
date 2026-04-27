import { normalizeUrl } from './normalize-url';

describe('normalizeUrl', () => {
  it('convierte el host a lowercase', () => {
    expect(normalizeUrl('https://EXAMPLE.COM/path')).toBe('https://example.com/path');
  });

  it('elimina fragmentos (#)', () => {
    expect(normalizeUrl('https://example.com/page#section')).toBe('https://example.com/page');
  });

  it('ordena query params alfabéticamente', () => {
    const result = normalizeUrl('https://example.com/?z=1&a=2&m=3');
    expect(result).toBe('https://example.com/?a=2&m=3&z=1');
  });

  it('es idempotente', () => {
    const url = 'https://EXAMPLE.COM/path?z=1&a=2#frag';
    const once = normalizeUrl(url);
    const twice = normalizeUrl(once);
    expect(once).toBe(twice);
  });

  it('maneja URLs sin query params ni fragmentos', () => {
    expect(normalizeUrl('https://example.com/')).toBe('https://example.com/');
  });

  it('preserva el path case-sensitive', () => {
    expect(normalizeUrl('https://example.com/CasePath')).toBe('https://example.com/CasePath');
  });
});
