import type { ColombianCity, ThreatType } from '@ciberguardian/shared-types';
import type { CommunityReport } from '../entities/community-report.js';

/** Datos agregados para el mapa de calor de reportes comunitarios */
export interface HeatmapDataDto {
  city: ColombianCity;
  latitude: number;
  longitude: number;
  threatType: ThreatType;
  count: number;
}

/** Interfaz Repository para la entidad CommunityReport */
export interface IReportRepository {
  saveReport(report: CommunityReport): Promise<CommunityReport>;
  getHeatmap(city?: ColombianCity, threatType?: ThreatType): Promise<HeatmapDataDto[]>;
  getRecentReports(city?: ColombianCity, limit?: number): Promise<CommunityReport[]>;
}
