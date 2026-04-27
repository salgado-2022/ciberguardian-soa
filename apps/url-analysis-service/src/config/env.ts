import { z } from 'zod';

/**
 * Esquema Zod para validar las variables de entorno del URL Analysis Service.
 * Si falta una variable obligatoria, el proceso falla con mensaje claro.
 */
const envSchema = z.object({
  URL_ANALYSIS_PORT: z
    .string()
    .default('3001')
    .transform(Number)
    .pipe(z.number().int().positive()),
  VIRUSTOTAL_API_KEY: z.string().default(''),
  VIRUSTOTAL_BASE_URL: z.string().default('https://www.virustotal.com/api/v3'),
  CACHE_TTL_MS: z
    .string()
    .default('86400000')
    .transform(Number)
    .pipe(z.number().int().nonnegative()),
  DATABASE_URL: z.string().default('./data/url-analysis.db'),
});

export type EnvConfig = z.infer<typeof envSchema>;

/**
 * Configuración validada del URL Analysis Service.
 * Si la validación falla, el proceso termina con un error descriptivo.
 */
function loadConfig(): EnvConfig {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const formatted = result.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(
      `Variables de entorno inválidas para url-analysis-service:\n${formatted}`,
    );
  }
  return result.data;
}

export const config = loadConfig();
