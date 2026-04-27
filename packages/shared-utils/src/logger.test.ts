import { createLogger } from './logger';

describe('createLogger', () => {
  it('crea un logger con el nombre del servicio', () => {
    const logger = createLogger('test-service');
    expect(logger).toBeDefined();
    expect(typeof logger.info).toBe('function');
    expect(typeof logger.error).toBe('function');
    expect(typeof logger.debug).toBe('function');
  });
});
