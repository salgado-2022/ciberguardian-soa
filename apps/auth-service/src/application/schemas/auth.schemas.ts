import { z } from 'zod';

/** Esquema de validación para registro de usuario */
export const RegisterInputSchema = z.object({
  email: z.string().email('El email no tiene un formato válido'),
  password: z.string().min(8, 'La contraseña debe tener mínimo 8 caracteres'),
  name: z.string().min(2, 'El nombre debe tener mínimo 2 caracteres'),
});

/** Esquema de validación para login */
export const LoginInputSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

/** Esquema de validación para refresh token */
export const RefreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
});

export type RegisterInput = z.infer<typeof RegisterInputSchema>;
export type LoginInput = z.infer<typeof LoginInputSchema>;
export type RefreshTokenInput = z.infer<typeof RefreshTokenSchema>;
