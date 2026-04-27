import type { IUrlAnalysisRepository } from '@ciberguardian/domain';
import type { AnalysisResultDto, PaginatedResponseDto } from '@ciberguardian/shared-types';

export interface GetHistoryInput {
  userId: string;
}

/**
 * Caso de uso para obtener el historial de análisis de un usuario.
 *
 * Retorna los últimos 20 análisis del usuario ordenados por fecha descendente,
 * en formato paginado estándar.
 *
 * Validates: Requirements 7.1, 7.2, 7.3
 */
export class GetAnalysisHistoryUseCase {
  constructor(
    private readonly repository: IUrlAnalysisRepository,
  ) {}

  async execute(input: GetHistoryInput): Promise<PaginatedResponseDto<AnalysisResultDto>> {
    const limit = 20;
    const analyses = await this.repository.findRecentByUserId(input.userId, limit);

    const items: AnalysisResultDto[] = analyses.map((a) => ({
      analysisId: a.id,
      url: a.url,
      riskLevel: a.riskLevel,
      detections: `${a.positives}/${a.total}`,
      threatType: a.threatType,
      explanation: a.explanation,
      cached: a.cached,
      analyzedAt: a.analyzedAt.toISOString(),
    }));

    return {
      items,
      page: 1,
      limit,
      total: items.length,
    };
  }
}
