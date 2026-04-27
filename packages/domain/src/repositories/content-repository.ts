import type { PaginatedResponseDto, ThreatType } from '@ciberguardian/shared-types';
import type { Article } from '../entities/article.js';

/** Interfaz Repository para la entidad Article */
export interface IContentRepository {
  getArticles(page: number, limit: number): Promise<PaginatedResponseDto<Article>>;
  getByThreatType(threatType: ThreatType): Promise<Article[]>;
  getById(id: string): Promise<Article | null>;
}
