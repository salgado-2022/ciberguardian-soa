import type { PaginatedResponseDto, ThreatType } from '@ciberguardian/shared-types';
import type { IContentRepository } from '@ciberguardian/domain';
import { Article } from '@ciberguardian/domain';

/**
 * Caso de uso para obtener artículos educativos paginados.
 * Soporta filtro opcional por tipo de amenaza (threatType).
 *
 * Validates: Requirements 10.1, 10.2, 10.3
 */
export class GetArticlesUseCase {
  constructor(private readonly contentRepository: IContentRepository) {}

  /**
   * Obtiene artículos educativos con paginación y filtro opcional.
   *
   * @param page Número de página (1-indexed, default 1).
   * @param limit Cantidad de artículos por página (default 10).
   * @param threatType Tipo de amenaza para filtrar (opcional).
   * @returns Respuesta paginada con artículos.
   */
  async execute(
    page: number = 1,
    limit: number = 10,
    threatType?: ThreatType,
  ): Promise<PaginatedResponseDto<Article>> {
    if (threatType) {
      const articles = await this.contentRepository.getByThreatType(threatType);
      const start = (page - 1) * limit;
      const paginatedItems = articles.slice(start, start + limit);

      return {
        items: paginatedItems,
        page,
        limit,
        total: articles.length,
      };
    }

    return this.contentRepository.getArticles(page, limit);
  }
}
