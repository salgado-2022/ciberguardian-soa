import { ThreatType } from '@ciberguardian/shared-types';

/**
 * Resultado de un análisis de VirusTotal (URL o archivo).
 */
export interface VirusTotalResult {
  /** Número de antivirus que detectaron la amenaza (malicious + suspicious). */
  positives: number;
  /** Número total de antivirus que analizaron el recurso. */
  total: number;
  /** Tipo de amenaza inferido de las categorías mayoritarias. */
  threatType: ThreatType;
}

/**
 * Contrato para clientes de VirusTotal (real o mock).
 * Permite intercambiar la implementación sin afectar la lógica de negocio.
 */
export interface IVirusTotalClient {
  /**
   * Analiza una URL consultando VirusTotal API v3.
   * @param url URL a analizar (se codifica en base64url internamente).
   */
  analyzeUrl(url: string): Promise<VirusTotalResult>;

  /**
   * Analiza un archivo por su hash SHA-256 consultando VirusTotal API v3.
   * @param fileHash Hash SHA-256 del archivo en hexadecimal.
   */
  analyzeFile(fileHash: string): Promise<VirusTotalResult>;
}
