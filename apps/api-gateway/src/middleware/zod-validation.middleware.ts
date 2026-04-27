import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

// ─── Zod Schemas para validación en el Gateway ───

const RegisterInputSchema = z.object({
  email: z.string().email('El email no tiene un formato válido'),
  password: z.string().min(8, 'La contraseña debe tener mínimo 8 caracteres'),
  name: z.string().min(2, 'El nombre debe tener mínimo 2 caracteres'),
});

const LoginInputSchema = z.object({
  email: z.string().email('El email no tiene un formato válido'),
  password: z.string().min(1, 'La contraseña es obligatoria'),
});

const RefreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'El refresh token es obligatorio'),
});

const AnalyzeUrlSchema = z.object({
  url: z.string().url('La URL no tiene un formato válido').refine(
    (u) => u.startsWith('http://') || u.startsWith('https://'),
    'La URL debe comenzar con http:// o https://',
  ),
});

const AnalyzeQrSchema = z.object({
  qrContent: z.string().min(1, 'El contenido del QR no puede estar vacío'),
});

const CreateReportSchema = z.object({
  url: z.string().url('La URL no tiene un formato válido'),
  city: z.enum(
    ['Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Bucaramanga'],
    {
      errorMap: () => ({
        message:
          'La ciudad proporcionada no es válida. Ciudades disponibles: Bogotá, Medellín, Cali, Barranquilla, Bucaramanga.',
      }),
    },
  ),
  channel: z.enum(['WhatsApp', 'Email', 'SMS', 'Redes Sociales', 'Otro'], {
    errorMap: () => ({
      message: 'El canal proporcionado no es válido.',
    }),
  }),
  description: z.string().max(500, 'La descripción no puede exceder 500 caracteres').optional(),
});

const SubscribeSchema = z.object({
  analysisId: z.string().uuid('El analysisId debe ser un UUID válido'),
});

/**
 * Mapeo de rutas a sus esquemas Zod correspondientes.
 * Solo se validan rutas POST con body JSON.
 */
const ROUTE_SCHEMAS: Record<string, z.ZodSchema> = {
  'POST:/api/v1/auth/register': RegisterInputSchema,
  'POST:/api/v1/auth/login': LoginInputSchema,
  'POST:/api/v1/auth/refresh': RefreshTokenSchema,
  'POST:/api/v1/analysis/url': AnalyzeUrlSchema,
  'POST:/api/v1/analysis/qr': AnalyzeQrSchema,
  'POST:/api/v1/reports': CreateReportSchema,
  'POST:/api/v1/notifications/subscribe': SubscribeSchema,
};

/**
 * Middleware de validación Zod para el API Gateway.
 * Valida el body de la solicitud contra el esquema correspondiente a la ruta.
 * Si la validación falla, retorna HTTP 400 con errores por campo en español.
 * Si no hay esquema para la ruta, deja pasar la solicitud.
 */
export function zodValidationMiddleware(req: Request, res: Response, next: NextFunction): void {
  const routeKey = `${req.method}:${req.path}`;
  const schema = ROUTE_SCHEMAS[routeKey];

  if (!schema) {
    next();
    return;
  }

  const result = schema.safeParse(req.body);
  if (!result.success) {
    const fieldErrors = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));

    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Los datos enviados no son válidos.',
        details: fieldErrors,
      },
    });
    return;
  }

  next();
}

/** Exportar schemas y mapeo para testing */
export {
  ROUTE_SCHEMAS,
  RegisterInputSchema,
  LoginInputSchema,
  RefreshTokenSchema,
  AnalyzeUrlSchema,
  AnalyzeQrSchema,
  CreateReportSchema,
  SubscribeSchema,
};
