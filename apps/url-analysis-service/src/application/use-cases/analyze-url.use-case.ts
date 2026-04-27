import { UrlAnalysis, type IUrlAnalysisRepository } from '@ciberguardian/domain';
import type { AnalysisResultDto } from '@ciberguardian/shared-types';
import { sha256 } from '@ciberguardian/shared-utils';
import { validateAndNormalizeUrl } from '../../domain/url-normalizer.js';
import { classifyRisk } from '../../domain/risk-classifier.js';
import type { IVirusTotalClient } from '../../infrastructure/http/virustotal-client.interface.js';

export interface AnalyzeUrlInput {
  url: string;
  userId: string;
}

/**
 * Caso de uso para analizar la seguridad de una URL.
 *
 * Flujo: valida y normaliza la URL → SHA-256 → consulta repositorio (caché/DB) →
 * si no hay resultado, invoca VirusTotal a través del Circuit Breaker →
 * clasifica el riesgo → persiste el resultado → retorna DTO.
 *
 * @throws {InvalidUrlError} Si la URL no es válida (no http/https).
 * @throws {VirusTotalUnavailableError} Si el Circuit Breaker está abierto y no hay caché.
 *
 * Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5
 */
export class AnalyzeUrlUseCase {
  constructor(
    private readonly repository: IUrlAnalysisRepository,
    private readonly virusTotalClient: IVirusTotalClient,
  ) {}

  async execute(input: AnalyzeUrlInput): Promise<AnalysisResultDto> {
    // 1. Validar y normalizar URL (lanza InvalidUrlError si no es http/https)
    const normalizedUrl = validateAndNormalizeUrl(input.url);

    // 2. Calcular hash SHA-256 de la URL normalizada
    const urlHash = sha256(normalizedUrl);

    // 3. Consultar repositorio (caché en memoria → DB)
    const cached = await this.repository.findByHash(urlHash);
    if (cached) {
      return this.toDto(cached, true);
    }

    // 4. Consultar VirusTotal a través del Circuit Breaker
    const vtResult = await this.virusTotalClient.analyzeUrl(normalizedUrl);

    // 5. Clasificar riesgo
    const classification = classifyRisk(vtResult.positives, vtResult.total, vtResult.threatType);

    // 6. Crear entidad y persistir
    const analysisId = crypto.randomUUID();
    const analyzedAt = new Date();

    const analysis = new UrlAnalysis(
      analysisId,
      normalizedUrl,
      urlHash,
      input.userId,
      classification.riskLevel,
      vtResult.positives,
      vtResult.total,
      classification.threatType,
      classification.explanation,
      false,
      analyzedAt,
    );

    await this.repository.save(analysis);

    // 7. Retornar DTO
    return this.toDto(analysis, false);
  }

  /**
   * Convierte una entidad UrlAnalysis al DTO de respuesta estándar.
   */
  private toDto(analysis: UrlAnalysis, cached: boolean): AnalysisResultDto {
    return {
      analysisId: analysis.id,
      url: analysis.url,
      riskLevel: analysis.riskLevel,
      detections: `${analysis.positives}/${analysis.total}`,
      threatType: analysis.threatType,
      explanation: analysis.explanation,
      cached,
      analyzedAt: analysis.analyzedAt.toISOString(),
    };
  }
}
