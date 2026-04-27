import { z } from 'zod';

/**
 * Esquema Zod para validar las variables de entorno del Auth Service.
 * Si falta una variable obligatoria, el proceso falla con mensaje claro.
 */
const envSchema = z.object({
  AUTH_SERVICE_PORT: z
    .string()
    .default('3000')
    .transform(Number)
    .pipe(z.number().int().positive()),
  JWT_PRIVATE_KEY_PATH: z.string().min(1, 'JWT_PRIVATE_KEY_PATH es obligatoria'),
  JWT_PUBLIC_KEY_PATH: z.string().min(1, 'JWT_PUBLIC_KEY_PATH es obligatoria'),
  DATABASE_URL: z.string().default('./data/auth.db'),
});

export type EnvConfig = z.infer<typeof envSchema>;

/**
 * Configuración validada del Auth Service.
 * Si la validación falla, el proceso termina con un error descriptivo.
 */
function loadConfig(): EnvConfig {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const formatted = result.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(
      `Variables de entorno inválidas para auth-service:\n${formatted}`,
    );
  }
  return result.data;
}

export const config = loadConfig();
