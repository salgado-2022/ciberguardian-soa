import type { ColombianCity } from '@ciberguardian/shared-types';
import { CommunityReport } from '@ciberguardian/domain';
import type { IReportRepository } from '@ciberguardian/domain';

/**
 * Caso de uso para obtener los reportes comunitarios más recientes.
 * Soporta filtro opcional por ciudad y límite configurable.
 *
 * Validates: Requirements 8.4
 */
export class GetRecentReportsUseCase {
  constructor(private readonly reportRepository: IReportRepository) {}

  /**
   * Obtiene los reportes más recientes.
   * @param city Filtro opcional por ciudad colombiana.
   * @param limit Cantidad máxima de reportes (default 20).
   * @returns Lista de reportes ordenados por fecha descendente.
   */
  async execute(city?: ColombianCity, limit: number = 20): Promise<CommunityReport[]> {
    return this.reportRepository.getRecentReports(city, limit);
  }
}
