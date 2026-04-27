import { ThreatType } from '@ciberguardian/shared-types';
import { IVirusTotalClient, VirusTotalResult } from './virustotal-client.interface';

/** Patrones que indican contenido peligroso (malware). */
const DANGEROUS_PATTERNS = ['malware', 'virus', 'hack'];

/** Patrones que indican contenido sospechoso (phishing). */
const SUSPICIOUS_PATTERNS = ['suspicious', 'sospechoso', 'phishing'];

/**
 * Cliente mock de VirusTotal para modo demo (sin API key).
 * Simula respuestas basadas en patrones encontrados en la URL o hash.
 *
 * Permite demostrar los tres niveles de riesgo sin necesidad de API key real.
 *
 * Validates: Requirements 3.8, 15.3
 */
export class MockVirusTotalClient implements IVirusTotalClient {
  async analyzeUrl(url: string): Promise<VirusTotalResult> {
    return this.simulateResponse(url);
  }

  async analyzeFile(fileHash: string): Promise<VirusTotalResult> {
    return this.simulateResponse(fileHash);
  }

  /**
   * Genera una respuesta simulada según patrones en el input.
   * - Contiene "malware", "virus" o "hack" → PELIGROSO (47/70, malware)
   * - Contiene "suspicious", "sospechoso" o "phishing" → SOSPECHOSO (3/70, phishing)
   * - Cualquier otro → SEGURO (0/70, clean)
   */
  private simulateResponse(input: string): VirusTotalResult {
    const lower = input.toLowerCase();

    if (DANGEROUS_PATTERNS.some((p) => lower.includes(p))) {
      return { positives: 47, total: 70, threatType: 'malware' as ThreatType };
    }

    if (SUSPICIOUS_PATTERNS.some((p) => lower.includes(p))) {
      return { positives: 3, total: 70, threatType: 'phishing' as ThreatType };
    }

    return { positives: 0, total: 70, threatType: 'clean' as ThreatType };
  }
}
