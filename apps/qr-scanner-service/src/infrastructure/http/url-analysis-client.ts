import axios from 'axios';
import type { AnalysisResultDto } from '@ciberguardian/shared-types';

/** Resultado del análisis QR: AnalysisResultDto + source: "qr". */
export interface QrAnalysisResultDto extends AnalysisResultDto {
  source: 'qr';
}

/**
 * Cliente HTTP que delega el análisis de URL al URL Analysis Service.
 * Envía POST /api/v1/analysis/url con la URL extraída del QR
 * y agrega `source: "qr"` a la respuesta.
 *
 * Validates: Requirements 6.2, 6.4
 */
export class UrlAnalysisClient {
  constructor(private readonly baseUrl: string) {}

  /**
   * Analiza una URL delegando al URL Analysis Service.
   *
   * @param url URL extraída del contenido QR.
   * @param userId ID del usuario autenticado.
   * @returns Resultado del análisis con `source: "qr"`.
   */
  async analyzeUrl(url: string, userId: string): Promise<QrAnalysisResultDto> {
    const response = await axios.post<AnalysisResultDto>(
      `${this.baseUrl}/api/v1/analysis/url`,
      { url },
      { headers: { 'x-user-id': userId } },
    );

    return {
      ...response.data,
      source: 'qr',
    };
  }
}
