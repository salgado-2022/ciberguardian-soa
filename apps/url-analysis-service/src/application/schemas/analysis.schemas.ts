import { z } from 'zod';

/**
 * Esquema Zod para validar la entrada del endpoint POST /api/v1/analysis/url.
 * Valida que la URL tenga formato válido y comience con http:// o https://.
 *
 * Validates: Requirements 3.1, 3.6, 11.4
 */
export const AnalyzeUrlSchema = z.object({
  url: z.string().url().refine(
    (u) => u.startsWith('http://') || u.startsWith('https://'),
    'La URL debe comenzar con http:// o https://',
  ),
});

export type AnalyzeUrlInput = z.infer<typeof AnalyzeUrlSchema>;
