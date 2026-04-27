import { z } from 'zod';

/**
 * Esquema Zod para validar la creación de un reporte comunitario.
 * Valida URL, ciudad colombiana, canal de recepción y descripción opcional.
 *
 * Validates: Requirements 8.1, 8.2, 8.5, 11.6
 */
export const CreateReportSchema = z.object({
  url: z.string().url(),
  city: z.enum(
    ['Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Bucaramanga'],
    {
      errorMap: () => ({
        message:
          'La ciudad proporcionada no es válida. Ciudades disponibles: Bogotá, Medellín, Cali, Barranquilla, Bucaramanga.',
      }),
    },
  ),
  channel: z.enum(['WhatsApp', 'Email', 'SMS', 'Redes Sociales', 'Otro']),
  description: z.string().max(500).optional(),
});

export type CreateReportInput = z.infer<typeof CreateReportSchema>;
