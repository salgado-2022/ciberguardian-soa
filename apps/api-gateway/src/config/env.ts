import { z } from 'zod';

/**
 * Esquema Zod para validar las variables de entorno del API Gateway.
 * Incluye URLs de todos los servicios backend, configuración JWT y rate limiting.
 */
const envSchema = z.object({
  API_GATEWAY_PORT: z
    .string()
    .default('8000')
    .transform(Number)
    .pipe(z.number().int().positive()),
  AUTH_SERVICE_URL: z.string().url().default('http://localhost:3000'),
  URL_ANALYSIS_SERVICE_URL: z.string().url().default('http://localhost:3001'),
  FILE_ANALYSIS_SERVICE_URL: z.string().url().default('http://localhost:3002'),
  QR_SCANNER_SERVICE_URL: z.string().url().default('http://localhost:3003'),
  NOTIFICATIONS_SERVICE_URL: z.string().url().default('http://localhost:3004'),
  REPORTS_SERVICE_URL: z.string().url().default('http://localhost:3005'),
  CONTENT_SERVICE_URL: z.string().url().default('http://localhost:3006'),
  JWT_PUBLIC_KEY_PATH: z.string().min(1, 'JWT_PUBLIC_KEY_PATH es obligatoria'),
  RATE_LIMIT_MAX: z
    .string()
    .default('20')
    .transform(Number)
    .pipe(z.number().int().positive()),
  RATE_LIMIT_WINDOW_MS: z
    .string()
    .default('3600000')
    .transform(Number)
    .pipe(z.number().int().positive()),
});

export type EnvConfig = z.infer<typeof envSchema>;

/**
 * Carga y valida la configuración del API Gateway.
 * Si falta una variable obligatoria, el proceso falla con mensaje descriptivo.
 */
function loadConfig(): EnvConfig {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const formatted = result.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(
      `Variables de entorno inválidas para api-gateway:\n${formatted}`,
    );
  }
  return result.data;
}

export const config = loadConfig();
