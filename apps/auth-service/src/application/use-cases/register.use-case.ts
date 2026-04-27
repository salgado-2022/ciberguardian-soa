import { User, type IUserRepository } from '@ciberguardian/domain';
import { RegisterInputSchema } from '../schemas/auth.schemas.js';
import type { BcryptService } from '../services/bcrypt.service.js';
import type { JwtService } from '../services/jwt.service.js';
import { EmailAlreadyExistsError } from '../../domain/errors/email-already-exists.error.js';

export interface RegisterResult {
  user: User;
  accessToken: string;
  refreshToken: string;
}

/**
 * Caso de uso de registro de usuario.
 * Valida input con Zod, verifica email único, hashea contraseña con bcrypt,
 * crea usuario y emite tokens JWT.
 */
export class RegisterUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly bcryptService: BcryptService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Registra un nuevo usuario en el sistema.
   * @param input Datos de registro (email, password, name).
   * @returns Usuario creado junto con access y refresh tokens.
   * @throws ZodError si los datos de entrada no son válidos.
   * @throws EmailAlreadyExistsError si el email ya está registrado.
   */
  async execute(input: unknown): Promise<RegisterResult> {
    const data = RegisterInputSchema.parse(input);

    const existing = await this.userRepository.findByEmail(data.email);
    if (existing) {
      throw new EmailAlreadyExistsError();
    }

    const passwordHash = await this.bcryptService.hash(data.password);
    const now = new Date();

    const user = new User(
      crypto.randomUUID(),
      data.email,
      data.name,
      passwordHash,
      undefined,
      now,
      now,
    );

    const savedUser = await this.userRepository.save(user);

    const accessToken = this.jwtService.signAccessToken(savedUser);
    const refreshToken = this.jwtService.signRefreshToken(savedUser.id);

    return { user: savedUser, accessToken, refreshToken };
  }
}
