import axios, { AxiosInstance } from 'axios';
import { ThreatType } from '@ciberguardian/shared-types';
import { IVirusTotalClient, VirusTotalResult } from './virustotal-client.interface';

/**
 * Estadísticas de análisis retornadas por VirusTotal API v3.
 */
interface VirusTotalStats {
  harmless: number;
  malicious: number;
  suspicious: number;
  undetected: number;
  timeout: number;
}

/**
 * Cliente HTTP real para la API v3 de VirusTotal.
 * Usa axios con header `x-apikey` para autenticación.
 *
 * Validates: Requirements 3.3, 15.4
 */
export class VirusTotalClient implements IVirusTotalClient {
  private readonly http: AxiosInstance;

  constructor(apiKey: string, baseUrl: string) {
    this.http = axios.create({
      baseURL: baseUrl,
      headers: { 'x-apikey': apiKey },
      timeout: 5000,
    });
  }

  /**
   * Analiza una URL consultando VirusTotal API v3.
   * Codifica la URL en base64url (sin padding) como requiere la API.
   */
  async analyzeUrl(url: string): Promise<VirusTotalResult> {
    const urlId = Buffer.from(url).toString('base64url');
    const response = await this.http.get(`/urls/${urlId}`);
    return this.mapResponse(response.data);
  }

  /**
   * Consulta el reporte de un archivo por su hash SHA-256.
   */
  async analyzeFile(fileHash: string): Promise<VirusTotalResult> {
    const response = await this.http.get(`/files/${fileHash}`);
    return this.mapResponse(response.data);
  }

  /**
   * Mapea la respuesta de VirusTotal al modelo de dominio.
   * Calcula positives = malicious + suspicious, total = suma de todas las categorías.
   * Infiere threatType de la categoría mayoritaria.
   */
  private mapResponse(data: { data: { attributes: { last_analysis_stats: VirusTotalStats } } }): VirusTotalResult {
    const stats = data.data.attributes.last_analysis_stats;
    const positives = stats.malicious + stats.suspicious;
    const total = stats.harmless + stats.malicious + stats.suspicious + stats.undetected + stats.timeout;
    const threatType = this.inferThreatType(stats);

    return { positives, total, threatType };
  }

  /**
   * Infiere el tipo de amenaza a partir de las estadísticas.
   * Si malicious > suspicious → malware, si suspicious > malicious → phishing,
   * si no hay detecciones → clean.
   */
  private inferThreatType(stats: VirusTotalStats): ThreatType {
    if (stats.malicious === 0 && stats.suspicious === 0) return 'clean';
    if (stats.malicious >= stats.suspicious) return 'malware';
    return 'phishing';
  }
}
