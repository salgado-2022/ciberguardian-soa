import axios from 'axios';
import type { RiskLevel } from '@ciberguardian/shared-types';

/** Resultado simplificado del re-análisis de URL */
export interface ReAnalysisResult {
  riskLevel: RiskLevel;
  analysisId: string;
}

/**
 * Cliente HTTP para comunicarse con el URL Analysis Service.
 * Permite re-analizar URLs suscritas para detectar cambios de riesgo.
 *
 * Validates: Requirements 9.4, 9.5
 */
export class UrlAnalysisClient {
  constructor(private readonly baseUrl: string) {}

  /**
   * Re-analiza una URL invocando el URL Analysis Service.
   * @param url URL a re-analizar.
   * @param userId ID del usuario para el header x-user-id.
   * @returns Resultado del re-análisis con el nuevo riskLevel.
   */
  async analyzeUrl(url: string, userId: string): Promise<ReAnalysisResult> {
    const response = await axios.post(
      `${this.baseUrl}/api/v1/analysis/url`,
      { url },
      {
        headers: { 'x-user-id': userId },
        timeout: 10000,
      },
    );

    return {
      riskLevel: response.data.riskLevel,
      analysisId: response.data.analysisId,
    };
  }
}
