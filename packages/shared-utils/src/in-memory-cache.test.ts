import { InMemoryCache } from './in-memory-cache';

describe('InMemoryCache', () => {
  let cache: InMemoryCache<string>;

  beforeEach(() => {
    cache = new InMemoryCache<string>(1000); // 1s TTL por defecto
  });

  it('almacena y recupera un valor', () => {
    cache.set('key1', 'value1');
    expect(cache.get('key1')).toBe('value1');
  });

  it('retorna undefined para clave inexistente', () => {
    expect(cache.get('missing')).toBeUndefined();
  });

  it('retorna undefined para entrada expirada y la limpia', () => {
    cache.set('key1', 'value1', 0); // TTL = 0 → expira inmediatamente
    expect(cache.get('key1')).toBeUndefined();
  });

  it('has() retorna true para entrada válida', () => {
    cache.set('key1', 'value1');
    expect(cache.has('key1')).toBe(true);
  });

  it('has() retorna false para entrada expirada y la limpia', () => {
    cache.set('key1', 'value1', 0);
    expect(cache.has('key1')).toBe(false);
  });

  it('has() retorna false para clave inexistente', () => {
    expect(cache.has('missing')).toBe(false);
  });

  it('delete() elimina una entrada', () => {
    cache.set('key1', 'value1');
    cache.delete('key1');
    expect(cache.get('key1')).toBeUndefined();
  });

  it('clear() elimina todas las entradas', () => {
    cache.set('key1', 'value1');
    cache.set('key2', 'value2');
    cache.clear();
    expect(cache.size()).toBe(0);
  });

  it('size() retorna solo entradas no expiradas', () => {
    cache.set('valid', 'v', 60_000);
    cache.set('expired', 'e', 0);
    expect(cache.size()).toBe(1);
  });

  it('usa defaultTtlMs cuando no se especifica ttlMs en set()', () => {
    const shortCache = new InMemoryCache<string>(0);
    shortCache.set('key1', 'value1');
    expect(shortCache.get('key1')).toBeUndefined();
  });

  it('permite sobreescribir un valor existente', () => {
    cache.set('key1', 'old');
    cache.set('key1', 'new');
    expect(cache.get('key1')).toBe('new');
  });
});
