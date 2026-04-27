import { Router, type Request, type Response, type NextFunction } from 'express';
import { ZodError } from 'zod';
import type { RegisterUseCase } from '../../application/use-cases/register.use-case.js';
import type { LoginUseCase } from '../../application/use-cases/login.use-case.js';
import type { RefreshTokenUseCase } from '../../application/use-cases/refresh-token.use-case.js';
import type { DeleteAccountUseCase } from '../../application/use-cases/delete-account.use-case.js';
import type { AuthenticatedRequest } from '../middleware/jwt-auth.middleware.js';

/**
 * Formatea un ZodError en respuesta HTTP 400 con detalles en español.
 */
function formatZodError(error: ZodError): object {
  return {
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Los datos enviados no son válidos',
      details: error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
    },
  };
}

/**
 * Serializa un usuario para la respuesta HTTP (solo campos públicos).
 */
function serializeUser(user: { id: string; email: string; name: string }) {
  return { id: user.id, email: user.email, name: user.name };
}

/**
 * Crea el router Express con los endpoints REST de autenticación.
 *
 * @param registerUseCase Caso de uso de registro.
 * @param loginUseCase Caso de uso de login.
 * @param refreshTokenUseCase Caso de uso de renovación de tokens.
 * @param deleteAccountUseCase Caso de uso de eliminación de cuenta.
 * @param jwtAuthMiddleware Middleware de autenticación JWT para rutas protegidas.
 * @returns Router Express configurado.
 */
export function createAuthRouter(
  registerUseCase: RegisterUseCase,
  loginUseCase: LoginUseCase,
  refreshTokenUseCase: RefreshTokenUseCase,
  deleteAccountUseCase: DeleteAccountUseCase,
  jwtAuthMiddleware: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void,
): Router {
  const router = Router();

  /**
   * POST /register — Registro de usuario.
   * Valida input con Zod, crea cuenta y retorna tokens JWT.
   */
  router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await registerUseCase.execute(req.body);
      res.status(201).json({
        user: serializeUser(result.user),
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      });
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json(formatZodError(error));
        return;
      }
      next(error);
    }
  });

  /**
   * POST /login — Inicio de sesión.
   * Verifica credenciales y retorna tokens JWT.
   */
  router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await loginUseCase.execute(req.body);
      res.status(200).json({
        user: serializeUser(result.user),
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      });
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json(formatZodError(error));
        return;
      }
      next(error);
    }
  });

  /**
   * POST /refresh — Renovación de tokens.
   * Valida refresh token y emite nuevo par.
   */
  router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await refreshTokenUseCase.execute(req.body);
      res.status(200).json({
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      });
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json(formatZodError(error));
        return;
      }
      next(error);
    }
  });

  /**
   * DELETE /me — Eliminación de cuenta (derecho al olvido).
   * Requiere autenticación JWT. Elimina todos los datos personales del usuario.
   */
  router.delete('/me', jwtAuthMiddleware, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      await deleteAccountUseCase.execute(req.userId!);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  return router;
}
