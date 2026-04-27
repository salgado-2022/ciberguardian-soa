import { jest } from '@jest/globals';
import { securityHeadersMiddleware } from './security-headers.middleware.js';

describe('securityHeadersMiddleware', () => {
  it('agrega X-Content-Type-Options: nosniff', () => {
    const req = {} as any;
    const res = { setHeader: jest.fn() } as any;
    const next = jest.fn();

    securityHeadersMiddleware(req, res, next);

    expect(res.setHeader).toHaveBeenCalledWith('X-Content-Type-Options', 'nosniff');
    expect(next).toHaveBeenCalled();
  });

  it('agrega X-Frame-Options: DENY', () => {
    const req = {} as any;
    const res = { setHeader: jest.fn() } as any;
    const next = jest.fn();

    securityHeadersMiddleware(req, res, next);

    expect(res.setHeader).toHaveBeenCalledWith('X-Frame-Options', 'DENY');
    expect(next).toHaveBeenCalled();
  });
});
