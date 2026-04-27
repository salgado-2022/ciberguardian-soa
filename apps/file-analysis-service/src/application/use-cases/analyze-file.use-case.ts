import { FileAnalysis, type IFileAnalysisRepository } from '@ciberguardian/domain';
import type { FileAnalysisResultDto } from '@ciberguardian/shared-types';
import { sha256 } from '@ciberguardian/shared-utils';
import { InvalidFileExtensionError } from '../../domain/errors/invalid-file-extension.error';
import { FileTooLargeError } from '../../domain/errors/file-too-large.error';
import { classifyRisk } from '../../domain/risk-classifier';
import type { IVirusTotalClient } from '../../infrastructure/http/virustotal-client.interface';

/** Extensiones de archivo permitidas (case-insensitive). */
const ALLOWED_EXTENSIONS = ['pdf', 'docx', 'apk', 'exe', 'zip'];

/** Tamaño máximo de archivo: 32 MB. */
const MAX_FILE_SIZE = 32 * 1024 * 1024;

export interface AnalyzeFileInput {
  fileBuffer: Buffer;
  fileName: string;
  userId: string;
}

/**
 * Caso de uso para analizar la seguridad de un archivo.
 *
 * Flujo: valida extensión y tamaño → SHA-256 del buffer → consulta repositorio (caché/DB) →
 * si no hay resultado, invoca VirusTotal a través del Circuit Breaker →
 * clasifica el riesgo → persiste el resultado → retorna DTO.
 *
 * @throws {InvalidFileExtensionError} Si la extensión no está en la lista permitida.
 * @throws {FileTooLargeError} Si el archivo excede 32 MB.
 * @throws {VirusTotalUnavailableError} Si el Circuit Breaker está abierto y no hay caché.
 *
 * Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.6
 */
export class AnalyzeFileUseCase {
  constructor(
    private readonly repository: IFileAnalysisRepository,
    private readonly virusTotalClient: IVirusTotalClient,
  ) {}

  async execute(input: AnalyzeFileInput): Promise<FileAnalysisResultDto> {
    // 1. Validar extensión (case-insensitive)
    const extension = this.extractExtension(input.fileName);
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      throw new InvalidFileExtensionError();
    }

    // 2. Validar tamaño ≤ 32 MB
    if (input.fileBuffer.length > MAX_FILE_SIZE) {
      throw new FileTooLargeError();
    }

    // 3. Calcular SHA-256 del buffer del archivo
    const fileHash = sha256(input.fileBuffer);

    // 4. Consultar repositorio (caché en memoria → DB)
    const cached = await this.repository.findByHash(fileHash);
    if (cached) {
      return this.toDto(cached, true);
    }

    // 5. Consultar VirusTotal a través del Circuit Breaker
    const vtResult = await this.virusTotalClient.analyzeFile(fileHash);

    // 6. Clasificar riesgo
    const classification = classifyRisk(vtResult.positives, vtResult.total, vtResult.threatType);

    // 7. Crear entidad y persistir
    const analysisId = crypto.randomUUID();
    const analyzedAt = new Date();

    const analysis = new FileAnalysis(
      analysisId,
      input.fileName,
      fileHash,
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

    // 8. Retornar DTO
    return this.toDto(analysis, false);
  }

  /**
   * Extrae la extensión del nombre de archivo en minúsculas.
   */
  private extractExtension(fileName: string): string {
    const parts = fileName.split('.');
    if (parts.length < 2) return '';
    return parts[parts.length - 1].toLowerCase();
  }

  /**
   * Convierte una entidad FileAnalysis al DTO de respuesta estándar.
   */
  private toDto(analysis: FileAnalysis, cached: boolean): FileAnalysisResultDto {
    return {
      analysisId: analysis.id,
      fileName: analysis.fileName,
      fileHash: analysis.fileHash,
      riskLevel: analysis.riskLevel,
      detections: `${analysis.positives}/${analysis.total}`,
      threatType: analysis.threatType,
      explanation: analysis.explanation,
      cached,
      analyzedAt: analysis.analyzedAt.toISOString(),
    };
  }
}
