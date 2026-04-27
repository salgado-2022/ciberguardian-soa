import { sha256 } from './sha256';

describe('sha256', () => {
  it('retorna hash hex lowercase de un string', () => {
    const hash = sha256('hello');
    expect(hash).toBe('2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824');
  });

  it('es determinista — mismo input produce mismo hash', () => {
    expect(sha256('test')).toBe(sha256('test'));
  });

  it('retorna hash hex lowercase de un Buffer', () => {
    const hash = sha256(Buffer.from('hello'));
    expect(hash).toBe('2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824');
  });

  it('produce hashes diferentes para inputs diferentes', () => {
    expect(sha256('a')).not.toBe(sha256('b'));
  });

  it('retorna un string de 64 caracteres hex', () => {
    const hash = sha256('anything');
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });
});
