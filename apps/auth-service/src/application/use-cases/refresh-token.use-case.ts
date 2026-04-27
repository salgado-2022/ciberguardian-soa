import type { IUserRepository } from '@ciberguardian/domain';
import { RefreshTokenSchema } from '../schemas/auth.schemas.js';
import type { JwtService } from '../services/jwt.service.js';
import { InvalidRefreshTokenError } from '../../domain/errors/invalid-refresh-token.error.js';

export interface RefreshTokenResult {
  accessToken: string;
  refreshToken: string;
}

/**
 * Caso de uso de renovación de tokens.
 * Valida el refresh token, busca el usuario y emite un nuevo par de tokens.
 */
export class RefreshTokenUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Renueva el par de tokens JWT.
   * @param input Objeto con refreshToken.
   * @returns Nuevo par de access y refresh tokens.
   * @throws InvalidRefreshTokenError si el token es inválido, expirado o el usuario no existe.
   */
  async execute(input: unknown): Promise<RefreshTokenResult> {
    const data = RefreshTokenSchema.parse(input);

    let payload;
    try {
      payload = this.jwtService.verifyRefreshToken(data.refreshToken);
    } catch {
      throw new InvalidRefreshTokenError();
    }

    const user = await this.userRepository.findById(payload.sub);
    if (!user) {
      throw new InvalidRefreshTokenError();
    }

    const accessToken = this.jwtService.signAccessToken(user);
    const refreshToken = this.jwtService.signRefreshToken(user.id);

    return { accessToken, refreshToken };
  }
}
