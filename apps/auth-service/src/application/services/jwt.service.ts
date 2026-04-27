import fs from 'node:fs';
import jwt from 'jsonwebtoken';
import type { JwtPayload, RefreshTokenPayload } from '@ciberguardian/shared-types';
import type { User } from '@ciberguardian/domain';
import { config } from '../../config/env.js';

const ACCESS_TOKEN_EXPIRY = '1h';
const REFRESH_TOKEN_EXPIRY = '7d';

/**
 * Servicio de firma y verificación de tokens JWT con RS256.
 * Lee las claves PEM desde las rutas configuradas en variables de entorno.
 */
export class JwtService {
  private readonly privateKey: string;
  private readonly publicKey: string;

  constructor() {
    this.privateKey = fs.readFileSync(config.JWT_PRIVATE_KEY_PATH, 'utf-8');
    this.publicKey = fs.readFileSync(config.JWT_PUBLIC_KEY_PATH, 'utf-8');
  }

  /**
   * Genera un access token JWT (1h) con datos del usuario.
   * @param user Usuario autenticado.
   * @returns Token JWT firmado con RS256.
   */
  signAccessToken(user: User): string {
    const payload = {
      sub: user.id,
      email: user.email,
      name: user.name,
    };
    return jwt.sign(payload, this.privateKey, {
      algorithm: 'RS256',
      expiresIn: ACCESS_TOKEN_EXPIRY,
    });
  }

  /**
   * Genera un refresh token JWT (7d).
   * @param userId ID del usuario.
   * @returns Refresh token firmado con RS256.
   */
  signRefreshToken(userId: string): string {
    const payload = {
      sub: userId,
      type: 'refresh' as const,
    };
    return jwt.sign(payload, this.privateKey, {
      algorithm: 'RS256',
      expiresIn: REFRESH_TOKEN_EXPIRY,
    });
  }

  /**
   * Verifica y decodifica un access token.
   * @param token Token JWT a verificar.
   * @returns Payload decodificado.
   * @throws Error si el token es inválido o ha expirado.
   */
  verifyAccessToken(token: string): JwtPayload {
    return jwt.verify(token, this.publicKey, {
      algorithms: ['RS256'],
    }) as JwtPayload;
  }

  /**
   * Verifica y decodifica un refresh token.
   * @param token Refresh token a verificar.
   * @returns Payload decodificado.
   * @throws Error si el token es inválido o ha expirado.
   */
  verifyRefreshToken(token: string): RefreshTokenPayload {
    const payload = jwt.verify(token, this.publicKey, {
      algorithms: ['RS256'],
    }) as RefreshTokenPayload;

    if (payload.type !== 'refresh') {
      throw new Error('Token no es de tipo refresh');
    }

    return payload;
  }
}
