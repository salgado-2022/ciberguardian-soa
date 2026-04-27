import type { FileAnalysis } from '../entities/file-analysis.js';

/** Interfaz Repository para la entidad FileAnalysis */
export interface IFileAnalysisRepository {
  findByHash(fileHash: string): Promise<FileAnalysis | null>;
  save(analysis: FileAnalysis): Promise<FileAnalysis>;
}
