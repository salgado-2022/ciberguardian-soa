import { randomUUID } from 'node:crypto';
import type { ColombianCity } from '@ciberguardian/shared-types';
import { CommunityReport } from '@ciberguardian/domain';
import type { IReportRepository } from '@ciberguardian/domain';
import { CreateReportSchema } from '../schemas/report.schemas.js';
import { CITY_COORDINATES } from '../../domain/city-coordinates.js';

/**
 * Caso de uso para crear un reporte comunitario de URL fraudulenta.
 * Valida los datos de entrada con Zod, asocia coordenadas geográficas
 * según la ciudad seleccionada y persiste el reporte.
 *
 * Validates: Requirements 8.1, 8.2, 8.5
 */
export class CreateReportUseCase {
  constructor(private readonly reportRepository: IReportRepository) {}

  /**
   * Crea un nuevo reporte comunitario.
   * @param input Datos del reporte (url, city, channel, description).
   * @param userId ID del usuario autenticado que crea el reporte.
   * @returns El reporte comunitario creado con coordenadas geográficas.
   */
  async execute(
    input: { url: string; city: string; channel: string; description?: string },
    userId: string,
  ): Promise<CommunityReport> {
    const validated = CreateReportSchema.parse(input);

    const coords = CITY_COORDINATES[validated.city as ColombianCity];

    const report = new CommunityReport(
      randomUUID(),
      validated.url,
      validated.city as ColombianCity,
      validated.channel,
      validated.description,
      userId,
      coords.latitude,
      coords.longitude,
      new Date(),
    );

    return this.reportRepository.saveReport(report);
  }
}
