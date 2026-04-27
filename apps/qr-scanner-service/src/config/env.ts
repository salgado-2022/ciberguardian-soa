import { z } from 'zod';

/**
 * Esquema Zod para validar las variables de entorno del QR Scanner Service.
 * Si falta una variable obligatoria, el proceso falla con mensaje claro.
 */
const envSchema = z.object({
  QR_SCANNER_PORT: z
    .string()
    .default('3003')
    .transform(Number)
    .pipe(z.number().int().positive()),
  URL_ANALYSIS_SERVICE_URL: z
    .string()
    .default('http://localhost:3001'),
});

export type EnvConfig = z.infer<typeof envSchema>;

/**
 * Configuración validada del QR Scanner Service.
 * Si la validación falla, el proceso termina con un error descriptivo.
 */
function loadConfig(): EnvConfig {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const formatted = result.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(
      `Variables de entorno inválidas para qr-scanner-service:\n${formatted}`,
    );
  }
  return result.data;
}

export const config = loadConfig();
