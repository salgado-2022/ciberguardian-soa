import type Database from 'better-sqlite3';
import type { PaginatedResponseDto, ThreatType } from '@ciberguardian/shared-types';
import { Article } from '@ciberguardian/domain';
import type { IContentRepository } from '@ciberguardian/domain';

/** Fila cruda de la tabla articles en SQLite */
interface ArticleRow {
  id: string;
  title: string;
  content: string;
  threat_type: string;
  summary: string;
  created_at: string;
  updated_at: string;
}

/**
 * Implementación SQLite del repositorio de contenido educativo.
 * Implementa IContentRepository con paginación y filtro por tipo de amenaza.
 *
 * Validates: Requirements 10.1, 10.2, 10.3, 10.4, 12.5
 */
export class SqliteContentRepository implements IContentRepository {
  constructor(private readonly db: Database.Database) {}

  /**
   * Obtiene artículos paginados.
   * @param page Número de página (1-indexed).
   * @param limit Cantidad de artículos por página.
   * @returns Respuesta paginada con artículos.
   */
  async getArticles(page: number, limit: number): Promise<PaginatedResponseDto<Article>> {
    const offset = (page - 1) * limit;

    const totalRow = this.db
      .prepare('SELECT COUNT(*) as count FROM articles')
      .get() as { count: number };

    const rows = this.db
      .prepare('SELECT * FROM articles ORDER BY created_at DESC LIMIT ? OFFSET ?')
      .all(limit, offset) as ArticleRow[];

    return {
      items: rows.map(this.toArticle),
      page,
      limit,
      total: totalRow.count,
    };
  }

  /**
   * Obtiene artículos filtrados por tipo de amenaza.
   * @param threatType Tipo de amenaza a filtrar.
   * @returns Lista de artículos que coinciden con el tipo de amenaza.
   */
  async getByThreatType(threatType: ThreatType): Promise<Article[]> {
    const rows = this.db
      .prepare('SELECT * FROM articles WHERE threat_type = ? ORDER BY created_at DESC')
      .all(threatType) as ArticleRow[];

    return rows.map(this.toArticle);
  }

  /**
   * Obtiene un artículo por su ID.
   * @param id Identificador del artículo.
   * @returns El artículo o null si no existe.
   */
  async getById(id: string): Promise<Article | null> {
    const row = this.db
      .prepare('SELECT * FROM articles WHERE id = ?')
      .get(id) as ArticleRow | undefined;

    return row ? this.toArticle(row) : null;
  }

  /** Convierte una fila de SQLite a la entidad Article del dominio. */
  private toArticle(row: ArticleRow): Article {
    return new Article(
      row.id,
      row.title,
      row.content,
      row.threat_type as ThreatType,
      row.summary,
      new Date(row.created_at),
      new Date(row.updated_at),
    );
  }
}
