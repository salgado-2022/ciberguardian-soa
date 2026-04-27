import type Database from 'better-sqlite3';
import { UrlAnalysis, type IUrlAnalysisRepository } from '@ciberguardian/domain';
import type { InMemoryCache } from '@ciberguardian/shared-utils';

/** Fila cruda de la tabla `url_analyses` en SQLite (snake_case). */
interface UrlAnalysisRow {
  id: string;
  url: string;
  url_hash: string;
  user_id: string;
  risk_level: string;
  positives: number;
  total: number;
  threat_type: string;
  explanation: string;
  cached: number;
  analyzed_at: string;
  created_at: string;
}

/**
 * Implementación SQLite del repositorio de análisis de URLs.
 * Integra InMemoryCache: consulta caché antes de DB en findByHash(),
 * y almacena en caché con TTL configurable al persistir.
 */
export class SqliteUrlAnalysisRepository implements IUrlAnalysisRepository {
  constructor(
    private readonly db: Database.Database,
    private readonly cache: InMemoryCache<UrlAnalysis>,
    private readonly cacheTtlMs: number,
  ) {}

  /**
   * Busca un análisis por hash de URL.
   * Primero consulta la caché en memoria; si no hay hit, consulta SQLite.
   * Si encuentra en DB, almacena en caché con TTL configurado.
   */
  async findByHash(urlHash: string): Promise<UrlAnalysis | null> {
    // 1. Consultar caché
    const cached = this.cache.get(urlHash);
    if (cached) {
      return new UrlAnalysis(
        cached.id,
        cached.url,
        cached.urlHash,
        cached.userId,
        cached.riskLevel,
        cached.positives,
        cached.total,
        cached.threatType,
        cached.explanation,
        true,
        cached.analyzedAt,
      );
    }

    // 2. Consultar SQLite
    const row = this.db
      .prepare('SELECT * FROM url_analyses WHERE url_hash = ? ORDER BY analyzed_at DESC LIMIT 1')
      .get(urlHash) as UrlAnalysisRow | undefined;

    if (!row) return null;

    const entity = this.toEntity(row);

    // 3. Guardar en caché con TTL
    this.cache.set(urlHash, entity, this.cacheTtlMs);

    return entity;
  }

  /**
   * Persiste un análisis de URL en SQLite y lo almacena en caché.
   */
  async save(analysis: UrlAnalysis): Promise<UrlAnalysis> {
    this.db
      .prepare(
        `INSERT INTO url_analyses (id, url, url_hash, user_id, risk_level, positives, total, threat_type, explanation, cached, analyzed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           url = excluded.url,
           url_hash = excluded.url_hash,
           user_id = excluded.user_id,
           risk_level = excluded.risk_level,
           positives = excluded.positives,
           total = excluded.total,
           threat_type = excluded.threat_type,
           explanation = excluded.explanation,
           cached = excluded.cached,
           analyzed_at = excluded.analyzed_at`,
      )
      .run(
        analysis.id,
        analysis.url,
        analysis.urlHash,
        analysis.userId,
        analysis.riskLevel,
        analysis.positives,
        analysis.total,
        analysis.threatType,
        analysis.explanation,
        analysis.cached ? 1 : 0,
        analysis.analyzedAt.toISOString(),
      );

    // Guardar en caché con TTL
    this.cache.set(analysis.urlHash, analysis, this.cacheTtlMs);

    return analysis;
  }

  /**
   * Retorna los análisis más recientes de un usuario, ordenados por fecha descendente.
   */
  async findRecentByUserId(userId: string, limit: number): Promise<UrlAnalysis[]> {
    const rows = this.db
      .prepare(
        'SELECT * FROM url_analyses WHERE user_id = ? ORDER BY analyzed_at DESC LIMIT ?',
      )
      .all(userId, limit) as UrlAnalysisRow[];

    return rows.map((row) => this.toEntity(row));
  }

  /**
   * Convierte una fila SQLite (snake_case) a la entidad UrlAnalysis (camelCase).
   */
  private toEntity(row: UrlAnalysisRow): UrlAnalysis {
    return new UrlAnalysis(
      row.id,
      row.url,
      row.url_hash,
      row.user_id,
      row.risk_level as UrlAnalysis['riskLevel'],
      row.positives,
      row.total,
      row.threat_type as UrlAnalysis['threatType'],
      row.explanation,
      row.cached === 1,
      new Date(row.analyzed_at),
    );
  }
}
