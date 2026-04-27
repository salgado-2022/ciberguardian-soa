import { z } from 'zod';

/**
 * Esquema Zod para validar las variables de entorno del Notifications Service.
 * Si falta una variable obligatoria, el proceso falla con mensaje claro.
 */
const envSchema = z.object({
  NOTIFICATIONS_PORT: z
    .string()
    .default('3004')
    .transform(Number)
    .pipe(z.number().int().positive()),
  URL_ANALYSIS_SERVICE_URL: z
    .string()
    .default('http://localhost:3001'),
  DATABASE_URL: z.string().default('./data/notifications.db'),
});

export type EnvConfig = z.infer<typeof envSchema>;

/**
 * Configuración validada del Notifications Service.
 * Si la validación falla, el proceso termina con un error descriptivo.
 */
function loadConfig(): EnvConfig {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const formatted = result.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(
      `Variables de entorno inválidas para notifications-service:\n${formatted}`,
    );
  }
  return result.data;
}

export const config = loadConfig();
