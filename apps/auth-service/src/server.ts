import express, { type Express } from 'express';
import {
  buildHealthResponse,
  buildReadyResponse,
  errorHandlerMiddleware,
} from '@ciberguardian/shared-utils';
import { getDatabase } from './infrastructure/persistence/database.js';
import { SqliteUserRepository } from './infrastructure/persistence/sqlite-user-repository.js';
import { BcryptService } from './application/services/bcrypt.service.js';
import { JwtService } from './application/services/jwt.service.js';
import { RegisterUseCase } from './application/use-cases/register.use-case.js';
import { LoginUseCase } from './application/use-cases/login.use-case.js';
import { RefreshTokenUseCase } from './application/use-cases/refresh-token.use-case.js';
import { DeleteAccountUseCase } from './application/use-cases/delete-account.use-case.js';
import { createAuthRouter } from './interface/rest/auth.controller.js';
import { createJwtAuthMiddleware } from './interface/middleware/jwt-auth.middleware.js';

/**
 * Crea y configura la aplicación Express del Auth Service.
 * Instancia todas las dependencias (repository, services, use cases),
 * monta el router de autenticación y configura middleware de errores.
 */
export function createApp(): Express {
  const app = express();

  app.use(express.json());

  // Health / Ready
  app.get('/health', (_req, res) => {
    res.json(buildHealthResponse('auth-service'));
  });

  app.get('/ready', (_req, res) => {
    res.json(buildReadyResponse('auth-service', { database: true }));
  });

  // --- Dependency wiring ---
  const db = getDatabase();
  const userRepository = new SqliteUserRepository(db);
  const bcryptService = new BcryptService();
  const jwtService = new JwtService();

  const registerUseCase = new RegisterUseCase(userRepository, bcryptService, jwtService);
  const loginUseCase = new LoginUseCase(userRepository, bcryptService, jwtService);
  const refreshTokenUseCase = new RefreshTokenUseCase(userRepository, jwtService);
  const deleteAccountUseCase = new DeleteAccountUseCase(userRepository);

  const jwtAuthMiddleware = createJwtAuthMiddleware(jwtService);

  // --- Auth routes ---
  const authRouter = createAuthRouter(
    registerUseCase,
    loginUseCase,
    refreshTokenUseCase,
    deleteAccountUseCase,
    jwtAuthMiddleware,
  );
  app.use('/api/v1/auth', authRouter);

  // Error handler (must be last)
  app.use(errorHandlerMiddleware);

  return app;
}
