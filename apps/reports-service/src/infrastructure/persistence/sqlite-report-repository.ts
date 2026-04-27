import type Database from 'better-sqlite3';
import type { ColombianCity, ThreatType } from '@ciberguardian/shared-types';
import { CommunityReport } from '@ciberguardian/domain';
import type { IReportRepository, HeatmapDataDto } from '@ciberguardian/domain';

/** Fila cruda de la tabla community_reports en SQLite */
interface ReportRow {
  id: string;
  url: string;
  city: string;
  channel: string;
  description: string | null;
  user_id: string;
  latitude: number;
  longitude: number;
  created_at: string;
}

/** Fila agregada para el mapa de calor */
interface HeatmapRow {
  city: string;
  latitude: number;
  longitude: number;
  count: number;
}

/**
 * Implementación SQLite del repositorio de reportes comunitarios.
 * Implementa IReportRepository con soporte para guardar reportes,
 * obtener datos de mapa de calor y listar reportes recientes.
 *
 * Validates: Requirements 8.1, 8.3, 8.4, 12.4
 */
export class SqliteReportRepository implements IReportRepository {
  constructor(private readonly db: Database.Database) {}

  /**
   * Persiste un reporte comunitario en la base de datos.
   * @param report Entidad CommunityReport a guardar.
   * @returns El reporte persistido.
   */
  async saveReport(report: CommunityReport): Promise<CommunityReport> {
    this.db
      .prepare(
        `INSERT INTO community_reports (id, url, city, channel, description, user_id, latitude, longitude, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        report.id,
        report.url,
        report.city,
        report.channel,
        report.description ?? null,
        report.userId,
        report.latitude,
        report.longitude,
        report.createdAt.toISOString(),
      );

    return report;
  }

  /**
   * Obtiene datos agregados para el mapa de calor de reportes comunitarios.
   * Agrupa por ciudad y opcionalmente filtra por ciudad y/o tipo de amenaza.
   * Nota: threatType no se almacena en community_reports, por lo que el filtro
   * por threatType no aplica en esta implementación simplificada.
   * @param city Filtro opcional por ciudad colombiana.
   * @param _threatType Filtro opcional por tipo de amenaza (reservado para futuro uso).
   * @returns Lista de datos agregados por ciudad con coordenadas y conteo.
   */
  async getHeatmap(city?: ColombianCity, _threatType?: ThreatType): Promise<HeatmapDataDto[]> {
    let sql = `
      SELECT city, latitude, longitude, COUNT(*) as count
      FROM community_reports
    `;
    const params: unknown[] = [];

    if (city) {
      sql += ' WHERE city = ?';
      params.push(city);
    }

    sql += ' GROUP BY city';

    const rows = this.db.prepare(sql).all(...params) as HeatmapRow[];

    return rows.map((row) => ({
      city: row.city as ColombianCity,
      latitude: row.latitude,
      longitude: row.longitude,
      threatType: 'phishing' as ThreatType,
      count: row.count,
    }));
  }

  /**
   * Obtiene los reportes más recientes, opcionalmente filtrados por ciudad.
   * @param city Filtro opcional por ciudad colombiana.
   * @param limit Cantidad máxima de reportes a retornar (default 20).
   * @returns Lista de reportes ordenados por fecha de creación descendente.
   */
  async getRecentReports(city?: ColombianCity, limit: number = 20): Promise<CommunityReport[]> {
    let sql = 'SELECT * FROM community_reports';
    const params: unknown[] = [];

    if (city) {
      sql += ' WHERE city = ?';
      params.push(city);
    }

    sql += ' ORDER BY created_at DESC LIMIT ?';
    params.push(limit);

    const rows = this.db.prepare(sql).all(...params) as ReportRow[];

    return rows.map(this.toReport);
  }

  /** Convierte una fila de SQLite a la entidad CommunityReport del dominio. */
  private toReport(row: ReportRow): CommunityReport {
    return new CommunityReport(
      row.id,
      row.url,
      row.city as ColombianCity,
      row.channel as CommunityReport['channel'],
      row.description ?? undefined,
      row.user_id,
      row.latitude,
      row.longitude,
      new Date(row.created_at),
    );
  }
}
