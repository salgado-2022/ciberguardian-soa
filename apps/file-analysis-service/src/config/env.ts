import { z } from 'zod';

/**
 * Esquema Zod para validar las variables de entorno del File Analysis Service.
 * Si falta una variable obligatoria, el proceso falla con mensaje claro.
 */
const envSchema = z.object({
  FILE_ANALYSIS_PORT: z
    .string()
    .default('3002')
    .transform(Number)
    .pipe(z.number().int().positive()),
  VIRUSTOTAL_API_KEY: z.string().default(''),
  MAX_FILE_SIZE_MB: z
    .string()
    .default('32')
    .transform(Number)
    .pipe(z.number().int().positive()),
  DATABASE_URL: z.string().default('./data/file-analysis.db'),
});

export type EnvConfig = z.infer<typeof envSchema>;

/**
 * Configuración validada del File Analysis Service.
 * Si la validación falla, el proceso termina con un error descriptivo.
 */
function loadConfig(): EnvConfig {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const formatted = result.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(
      `Variables de entorno inválidas para file-analysis-service:\n${formatted}`,
    );
  }
  return result.data;
}

export const config = loadConfig();
