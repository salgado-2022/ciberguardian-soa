import type Database from 'better-sqlite3';
import { FileAnalysis, type IFileAnalysisRepository } from '@ciberguardian/domain';
import type { InMemoryCache } from '@ciberguardian/shared-utils';

/** Fila cruda de la tabla `file_analyses` en SQLite (snake_case). */
interface FileAnalysisRow {
  id: string;
  file_name: string;
  file_hash: string;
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
 * Implementación SQLite del repositorio de análisis de archivos.
 * Integra InMemoryCache: consulta caché antes de DB en findByHash(),
 * y almacena en caché con TTL configurable al persistir.
 */
export class SqliteFileAnalysisRepository implements IFileAnalysisRepository {
  constructor(
    private readonly db: Database.Database,
    private readonly cache: InMemoryCache<FileAnalysis>,
    private readonly cacheTtlMs: number,
  ) {}

  /**
   * Busca un análisis por hash de archivo.
   * Primero consulta la caché en memoria; si no hay hit, consulta SQLite.
   * Si encuentra en DB, almacena en caché con TTL configurado.
   */
  async findByHash(fileHash: string): Promise<FileAnalysis | null> {
    // 1. Consultar caché
    const cached = this.cache.get(fileHash);
    if (cached) {
      return new FileAnalysis(
        cached.id,
        cached.fileName,
        cached.fileHash,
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
      .prepare('SELECT * FROM file_analyses WHERE file_hash = ? ORDER BY analyzed_at DESC LIMIT 1')
      .get(fileHash) as FileAnalysisRow | undefined;

    if (!row) return null;

    const entity = this.toEntity(row);

    // 3. Guardar en caché con TTL
    this.cache.set(fileHash, entity, this.cacheTtlMs);

    return entity;
  }

  /**
   * Persiste un análisis de archivo en SQLite y lo almacena en caché.
   */
  async save(analysis: FileAnalysis): Promise<FileAnalysis> {
    this.db
      .prepare(
        `INSERT INTO file_analyses (id, file_name, file_hash, user_id, risk_level, positives, total, threat_type, explanation, cached, analyzed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           file_name = excluded.file_name,
           file_hash = excluded.file_hash,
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
        analysis.fileName,
        analysis.fileHash,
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
    this.cache.set(analysis.fileHash, analysis, this.cacheTtlMs);

    return analysis;
  }

  /**
   * Convierte una fila SQLite (snake_case) a la entidad FileAnalysis (camelCase).
   */
  private toEntity(row: FileAnalysisRow): FileAnalysis {
    return new FileAnalysis(
      row.id,
      row.file_name,
      row.file_hash,
      row.user_id,
      row.risk_level as FileAnalysis['riskLevel'],
      row.positives,
      row.total,
      row.threat_type as FileAnalysis['threatType'],
      row.explanation,
      row.cached === 1,
      new Date(row.analyzed_at),
    );
  }
}
