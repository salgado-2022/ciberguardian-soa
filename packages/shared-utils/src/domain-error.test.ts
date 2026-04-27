import { DomainError } from './domain-error';

class TestError extends DomainError {
  readonly code = 'TEST_ERROR';
  readonly httpStatus = 400;
}

describe('DomainError', () => {
  it('es instancia de Error', () => {
    const err = new TestError('mensaje de prueba');
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(DomainError);
  });

  it('expone code, httpStatus y message', () => {
    const err = new TestError('algo salió mal');
    expect(err.code).toBe('TEST_ERROR');
    expect(err.httpStatus).toBe(400);
    expect(err.message).toBe('algo salió mal');
  });

  it('tiene el nombre de la clase concreta', () => {
    const err = new TestError('test');
    expect(err.name).toBe('TestError');
  });
});
