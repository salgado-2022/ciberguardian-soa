import type { ColombianCity, ThreatType } from '@ciberguardian/shared-types';
import type { IReportRepository, HeatmapDataDto } from '@ciberguardian/domain';

/**
 * Caso de uso para obtener datos del mapa de calor de reportes comunitarios.
 * Agrega reportes por ciudad y tipo de amenaza para visualización geográfica.
 *
 * Validates: Requirements 8.3
 */
export class GetHeatmapUseCase {
  constructor(private readonly reportRepository: IReportRepository) {}

  /**
   * Obtiene datos agregados para el mapa de calor.
   * @param city Filtro opcional por ciudad colombiana.
   * @param threatType Filtro opcional por tipo de amenaza.
   * @returns Lista de datos agregados con coordenadas y conteo por ciudad.
   */
  async execute(city?: ColombianCity, threatType?: ThreatType): Promise<HeatmapDataDto[]> {
    return this.reportRepository.getHeatmap(city, threatType);
  }
}
