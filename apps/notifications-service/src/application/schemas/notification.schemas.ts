import { z } from 'zod';

/**
 * Esquema Zod para validar la entrada de suscripción a notificaciones.
 * Requiere analysisId (UUID), url (URL válida) y riskLevel.
 *
 * Validates: Requirements 9.1
 */
export const SubscribeSchema = z.object({
  analysisId: z.string().uuid(),
  url: z.string().url(),
  riskLevel: z.enum(['SEGURO', 'SOSPECHOSO', 'PELIGROSO']),
});

export type SubscribeInput = z.infer<typeof SubscribeSchema>;
