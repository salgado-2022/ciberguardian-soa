import { Router, type Request, type Response, type NextFunction } from 'express';
import type { ColombianCity, ThreatType } from '@ciberguardian/shared-types';
import type { CreateReportUseCase } from '../../application/use-cases/create-report.use-case.js';
import type { GetHeatmapUseCase } from '../../application/use-cases/get-heatmap.use-case.js';
import type { GetRecentReportsUseCase } from '../../application/use-cases/get-recent-reports.use-case.js';

const VALID_CITIES = new Set<string>([
  'Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Bucaramanga',
]);

/**
 * Crea el router Express para los endpoints de reportes comunitarios.
 * POST /reports requiere userId (x-user-id header).
 * GET /reports/heatmap y GET /reports/recent son públicos.
 *
 * Validates: Requirements 8.1, 8.3, 8.4, 11.6
 */
export function createReportsRouter(
  createReportUseCase: CreateReportUseCase,
  getHeatmapUseCase: GetHeatmapUseCase,
  getRecentReportsUseCase: GetRecentReportsUseCase,
): Router {
  const router = Router();

  /**
   * POST /reports
   * Crea un reporte comunitario de URL fraudulenta.
   * Requiere header x-user-id con el ID del usuario autenticado.
   */
  router.post('/reports', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.headers['x-user-id'] as string | undefined;
      if (!userId) {
        res.status(401).json({
          error: {
            code: 'UNAUTHORIZED',
            message: 'Se requiere autenticación para crear un reporte.',
          },
        });
        return;
      }

      const report = await createReportUseCase.execute(req.body, userId);
      res.status(201).json(report);
    } catch (error) {
      next(error);
    }
  });

  /**
   * GET /reports/heatmap
   * Obtiene datos agregados para el mapa de calor de reportes.
   * Público, sin autenticación. Query params opcionales: city, threatType.
   */
  router.get('/reports/heatmap', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const cityParam = req.query.city as string | undefined;
      const threatTypeParam = req.query.threatType as string | undefined;

      let city: ColombianCity | undefined;
      if (cityParam) {
        if (!VALID_CITIES.has(cityParam)) {
          res.status(400).json({
            error: {
              code: 'INVALID_CITY',
              message:
                'La ciudad proporcionada no es válida. Ciudades disponibles: Bogotá, Medellín, Cali, Barranquilla, Bucaramanga.',
            },
          });
          return;
        }
        city = cityParam as ColombianCity;
      }

      const threatType = threatTypeParam as ThreatType | undefined;
      const heatmap = await getHeatmapUseCase.execute(city, threatType);
      res.json(heatmap);
    } catch (error) {
      next(error);
    }
  });

  /**
   * GET /reports/recent
   * Obtiene los reportes comunitarios más recientes.
   * Público, sin autenticación. Query params opcionales: city, limit (default 20).
   */
  router.get('/reports/recent', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const cityParam = req.query.city as string | undefined;
      const limitParam = req.query.limit as string | undefined;

      let city: ColombianCity | undefined;
      if (cityParam) {
        if (!VALID_CITIES.has(cityParam)) {
          res.status(400).json({
            error: {
              code: 'INVALID_CITY',
              message:
                'La ciudad proporcionada no es válida. Ciudades disponibles: Bogotá, Medellín, Cali, Barranquilla, Bucaramanga.',
            },
          });
          return;
        }
        city = cityParam as ColombianCity;
      }

      const limit = limitParam ? Math.min(100, Math.max(1, parseInt(limitParam, 10) || 20)) : 20;
      const reports = await getRecentReportsUseCase.execute(city, limit);
      res.json(reports);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
