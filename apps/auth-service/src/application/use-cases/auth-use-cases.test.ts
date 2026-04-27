import { User, type IUserRepository } from '@ciberguardian/domain';
import { RegisterUseCase } from './register.use-case.js';
import { LoginUseCase } from './login.use-case.js';
import { RefreshTokenUseCase } from './refresh-token.use-case.js';
import { DeleteAccountUseCase } from './delete-account.use-case.js';
import { BcryptService } from '../services/bcrypt.service.js';
import { JwtService } from '../services/jwt.service.js';
import { EmailAlreadyExistsError } from '../../domain/errors/email-already-exists.error.js';
import { InvalidCredentialsError } from '../../domain/errors/invalid-credentials.error.js';
import { InvalidRefreshTokenError } from '../../domain/errors/invalid-refresh-token.error.js';
import { ZodError } from 'zod';

// ─── Mock del JwtService ───

function createMockJwtService(): JwtService {
  return {
    signAccessToken: jest.fn().mockReturnValue('mock-access-token'),
    signRefreshToken: jest.fn().mockReturnValue('mock-refresh-token'),
    verifyAccessToken: jest.fn(),
    verifyRefreshToken: jest.fn(),
  } as unknown as JwtService;
}

// ─── Mock del BcryptService ───

function createMockBcryptService(): BcryptService {
  return {
    hash: jest.fn().mockResolvedValue('hashed-password'),
    compare: jest.fn().mockResolvedValue(true),
  } as unknown as BcryptService;
}

// ─── Mock del IUserRepository ───

function createMockUserRepository(): jest.Mocked<IUserRepository> {
  return {
    findByEmail: jest.fn().mockResolvedValue(null),
    findById: jest.fn().mockResolvedValue(null),
    save: jest.fn().mockImplementation(async (user: User) => user),
    updateLastLogin: jest.fn().mockResolvedValue(undefined),
    delete: jest.fn().mockResolvedValue(undefined),
  };
}

// ─── Helpers ───

const validUser = new User(
  '550e8400-e29b-41d4-a716-446655440000',
  'test@example.com',
  'Juan Pérez',
  '$2b$12$hashedpassword',
  undefined,
  new Date('2025-01-01'),
  new Date('2025-01-01'),
);

// ─── RegisterUseCase ───

describe('RegisterUseCase', () => {
  let useCase: RegisterUseCase;
  let repo: jest.Mocked<IUserRepository>;
  let bcryptService: BcryptService;
  let jwtService: JwtService;

  beforeEach(() => {
    repo = createMockUserRepository();
    bcryptService = createMockBcryptService();
    jwtService = createMockJwtService();
    useCase = new RegisterUseCase(repo, bcryptService, jwtService);
  });

  it('registra un usuario correctamente con datos válidos', async () => {
    const input = { email: 'nuevo@example.com', password: 'password123', name: 'María López' };

    const result = await useCase.execute(input);

    expect(result.user.email).toBe('nuevo@example.com');
    expect(result.user.name).toBe('María López');
    expect(result.accessToken).toBe('mock-access-token');
    expect(result.refreshToken).toBe('mock-refresh-token');
    expect(bcryptService.hash).toHaveBeenCalledWith('password123');
    expect(repo.save).toHaveBeenCalled();
    expect(jwtService.signAccessToken).toHaveBeenCalled();
    expect(jwtService.signRefreshToken).toHaveBeenCalled();
  });

  it('lanza EmailAlreadyExistsError si el email ya existe', async () => {
    repo.findByEmail.mockResolvedValue(validUser);
    const input = { email: 'test@example.com', password: 'password123', name: 'Otro Nombre' };

    await expect(useCase.execute(input)).rejects.toThrow(EmailAlreadyExistsError);
  });

  it('lanza ZodError si el email es inválido', async () => {
    const input = { email: 'no-es-email', password: 'password123', name: 'Juan' };

    await expect(useCase.execute(input)).rejects.toThrow(ZodError);
  });

  it('lanza ZodError si la contraseña tiene menos de 8 caracteres', async () => {
    const input = { email: 'test@example.com', password: '1234567', name: 'Juan' };

    await expect(useCase.execute(input)).rejects.toThrow(ZodError);
  });

  it('lanza ZodError si el nombre tiene menos de 2 caracteres', async () => {
    const input = { email: 'test@example.com', password: 'password123', name: 'J' };

    await expect(useCase.execute(input)).rejects.toThrow(ZodError);
  });
});

// ─── LoginUseCase ───

describe('LoginUseCase', () => {
  let useCase: LoginUseCase;
  let repo: jest.Mocked<IUserRepository>;
  let bcryptService: BcryptService;
  let jwtService: JwtService;

  beforeEach(() => {
    repo = createMockUserRepository();
    bcryptService = createMockBcryptService();
    jwtService = createMockJwtService();
    useCase = new LoginUseCase(repo, bcryptService, jwtService);
  });

  it('autentica correctamente con credenciales válidas', async () => {
    repo.findByEmail.mockResolvedValue(validUser);
    const input = { email: 'test@example.com', password: 'password123' };

    const result = await useCase.execute(input);

    expect(result.user.email).toBe('test@example.com');
    expect(result.accessToken).toBe('mock-access-token');
    expect(result.refreshToken).toBe('mock-refresh-token');
    expect(repo.updateLastLogin).toHaveBeenCalledWith(validUser.id);
  });

  it('lanza InvalidCredentialsError si el usuario no existe', async () => {
    repo.findByEmail.mockResolvedValue(null);
    const input = { email: 'noexiste@example.com', password: 'password123' };

    await expect(useCase.execute(input)).rejects.toThrow(InvalidCredentialsError);
  });

  it('lanza InvalidCredentialsError si la contraseña no coincide', async () => {
    repo.findByEmail.mockResolvedValue(validUser);
    (bcryptService.compare as jest.Mock).mockResolvedValue(false);
    const input = { email: 'test@example.com', password: 'wrongpassword' };

    await expect(useCase.execute(input)).rejects.toThrow(InvalidCredentialsError);
  });
});

// ─── RefreshTokenUseCase ───

describe('RefreshTokenUseCase', () => {
  let useCase: RefreshTokenUseCase;
  let repo: jest.Mocked<IUserRepository>;
  let jwtService: JwtService;

  beforeEach(() => {
    repo = createMockUserRepository();
    jwtService = createMockJwtService();
    useCase = new RefreshTokenUseCase(repo, jwtService);
  });

  it('emite nuevo par de tokens con refresh token válido', async () => {
    (jwtService.verifyRefreshToken as jest.Mock).mockReturnValue({
      sub: validUser.id,
      type: 'refresh',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 604800,
    });
    repo.findById.mockResolvedValue(validUser);

    const result = await useCase.execute({ refreshToken: 'valid-refresh-token' });

    expect(result.accessToken).toBe('mock-access-token');
    expect(result.refreshToken).toBe('mock-refresh-token');
  });

  it('lanza InvalidRefreshTokenError si el token es inválido', async () => {
    (jwtService.verifyRefreshToken as jest.Mock).mockImplementation(() => {
      throw new Error('invalid token');
    });

    await expect(useCase.execute({ refreshToken: 'invalid-token' }))
      .rejects.toThrow(InvalidRefreshTokenError);
  });

  it('lanza InvalidRefreshTokenError si el usuario no existe', async () => {
    (jwtService.verifyRefreshToken as jest.Mock).mockReturnValue({
      sub: 'nonexistent-id',
      type: 'refresh',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 604800,
    });
    repo.findById.mockResolvedValue(null);

    await expect(useCase.execute({ refreshToken: 'valid-but-orphan' }))
      .rejects.toThrow(InvalidRefreshTokenError);
  });
});

// ─── DeleteAccountUseCase ───

describe('DeleteAccountUseCase', () => {
  let useCase: DeleteAccountUseCase;
  let repo: jest.Mocked<IUserRepository>;

  beforeEach(() => {
    repo = createMockUserRepository();
    useCase = new DeleteAccountUseCase(repo);
  });

  it('elimina la cuenta del usuario correctamente', async () => {
    await useCase.execute('user-id-123');

    expect(repo.delete).toHaveBeenCalledWith('user-id-123');
  });
});
