import type { User, IUserRepository } from '@ciberguardian/domain';
import { LoginInputSchema } from '../schemas/auth.schemas.js';
import type { BcryptService } from '../services/bcrypt.service.js';
import type { JwtService } from '../services/jwt.service.js';
import { InvalidCredentialsError } from '../../domain/errors/invalid-credentials.error.js';

export interface LoginResult {
  user: User;
  accessToken: string;
  refreshToken: string;
}

/**
 * Caso de uso de login.
 * Verifica credenciales, actualiza lastLogin y emite JWT + refresh token.
 */
export class LoginUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly bcryptService: BcryptService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Autentica un usuario con email y contraseña.
   * @param input Datos de login (email, password).
   * @returns Usuario autenticado junto con access y refresh tokens.
   * @throws ZodError si los datos de entrada no son válidos.
   * @throws InvalidCredentialsError si el email no existe o la contraseña no coincide.
   */
  async execute(input: unknown): Promise<LoginResult> {
    const data = LoginInputSchema.parse(input);

    const user = await this.userRepository.findByEmail(data.email);
    if (!user) {
      throw new InvalidCredentialsError();
    }

    const passwordMatch = await this.bcryptService.compare(data.password, user.passwordHash);
    if (!passwordMatch) {
      throw new InvalidCredentialsError();
    }

    await this.userRepository.updateLastLogin(user.id);

    const accessToken = this.jwtService.signAccessToken(user);
    const refreshToken = this.jwtService.signRefreshToken(user.id);

    return { user, accessToken, refreshToken };
  }
}
