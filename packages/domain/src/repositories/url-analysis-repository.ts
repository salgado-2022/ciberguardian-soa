import type { UrlAnalysis } from '../entities/url-analysis.js';

/** Interfaz Repository para la entidad UrlAnalysis */
export interface IUrlAnalysisRepository {
  findByHash(urlHash: string): Promise<UrlAnalysis | null>;
  save(analysis: UrlAnalysis): Promise<UrlAnalysis>;
  findRecentByUserId(userId: string, limit: number): Promise<UrlAnalysis[]>;
}
