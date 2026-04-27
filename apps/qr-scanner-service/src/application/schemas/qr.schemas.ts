import { z } from 'zod';

/**
 * Esquema Zod para validar la entrada del endpoint POST /api/v1/analysis/qr.
 * Valida que el contenido del QR no esté vacío.
 *
 * Validates: Requirements 6.1, 6.3
 */
export const AnalyzeQrSchema = z.object({
  qrContent: z.string().min(1, 'El contenido del QR no puede estar vacío'),
});

export type AnalyzeQrInput = z.infer<typeof AnalyzeQrSchema>;
