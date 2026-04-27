import { InvalidQrContentError } from '../../domain/errors/invalid-qr-content.error.js';
import type { UrlAnalysisClient, QrAnalysisResultDto } from '../../infrastructure/http/url-analysis-client.js';

/** Regex para extraer la primera URL http/https del contenido QR. */
const URL_REGEX = /(https?:\/\/[^\s]+)/i;

export interface AnalyzeQrInput {
  qrContent: string;
  userId: string;
}

/**
 * Caso de uso para analizar el contenido de un código QR.
 *
 * Flujo: recibe texto decodificado del QR → extrae URL con regex →
 * si no contiene URL válida, lanza InvalidQrContentError →
 * delega análisis al URL Analysis Service vía HTTP →
 * agrega `source: "qr"` a la respuesta.
 *
 * @throws {InvalidQrContentError} Si el QR no contiene una URL http/https.
 *
 * Validates: Requirements 6.1, 6.2, 6.3, 6.4
 */
export class AnalyzeQrUseCase {
  constructor(private readonly urlAnalysisClient: UrlAnalysisClient) {}

  async execute(input: AnalyzeQrInput): Promise<QrAnalysisResultDto> {
    // 1. Extraer URL del contenido QR
    const match = input.qrContent.match(URL_REGEX);
    if (!match) {
      throw new InvalidQrContentError();
    }

    const extractedUrl = match[1];

    // 2. Delegar análisis al URL Analysis Service
    return this.urlAnalysisClient.analyzeUrl(extractedUrl, input.userId);
  }
}
