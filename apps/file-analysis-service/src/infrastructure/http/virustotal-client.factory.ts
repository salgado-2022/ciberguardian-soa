import { config } from '../../config/env';
import { IVirusTotalClient } from './virustotal-client.interface';
import { VirusTotalClient } from './virustotal-client';
import { MockVirusTotalClient } from './mock-virustotal-client';

/**
 * Factory que selecciona el cliente de VirusTotal apropiado.
 * - Si `VIRUSTOTAL_API_KEY` está configurada → cliente real (axios).
 * - Si no está configurada → cliente mock (respuestas simuladas).
 *
 * Validates: Requirements 15.3, 15.4
 */
export function createVirusTotalClient(): IVirusTotalClient {
  if (config.VIRUSTOTAL_API_KEY) {
    return new VirusTotalClient(config.VIRUSTOTAL_API_KEY, 'https://www.virustotal.com/api/v3');
  }
  return new MockVirusTotalClient();
}
