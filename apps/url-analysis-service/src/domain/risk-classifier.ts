import { RiskLevel, ThreatType } from '@ciberguardian/shared-types';

/**
 * Resultado de la clasificación de riesgo de una URL o archivo.
 */
export interface ClassificationResult {
  riskLevel: RiskLevel;
  explanation: string;
  threatType: ThreatType;
}

/**
 * Clasifica el nivel de riesgo a partir del conteo de detecciones de VirusTotal.
 *
 * Reglas de clasificación:
 * - 0 detecciones → SEGURO
 * - 1 a 4 detecciones → SOSPECHOSO
 * - 5 o más detecciones → PELIGROSO
 *
 * Genera explicaciones en español contextualizado para Colombia
 * (Nequi, Daviplata, DIAN, PSE).
 *
 * @param positives Número de antivirus que marcaron la URL/archivo como amenaza.
 * @param total Número total de antivirus que analizaron la URL/archivo.
 * @param threatType Tipo de amenaza detectada (opcional, se infiere si no se proporciona).
 * @returns Resultado con nivel de riesgo, explicación en español y tipo de amenaza.
 *
 * Validates: Requirements 3.4, 13.1, 13.2, 13.3, 13.4
 */
export function classifyRisk(
  positives: number,
  total: number,
  threatType?: ThreatType,
): ClassificationResult {
  const riskLevel = computeRiskLevel(positives);
  const resolvedThreatType = threatType ?? inferThreatType(riskLevel);
  const explanation = buildExplanation(riskLevel, resolvedThreatType, positives, total);

  return { riskLevel, explanation, threatType: resolvedThreatType };
}

/**
 * Determina el nivel de riesgo según el número de detecciones.
 */
function computeRiskLevel(positives: number): RiskLevel {
  if (positives === 0) return 'SEGURO';
  if (positives <= 4) return 'SOSPECHOSO';
  return 'PELIGROSO';
}

/**
 * Infiere el tipo de amenaza cuando no se proporciona explícitamente.
 * SEGURO → 'clean', SOSPECHOSO/PELIGROSO → 'phishing' (más común en Colombia).
 */
function inferThreatType(riskLevel: RiskLevel): ThreatType {
  return riskLevel === 'SEGURO' ? 'clean' : 'phishing';
}

/**
 * Genera la explicación en español contextualizado para Colombia.
 * Los mensajes mencionan Nequi, Daviplata, DIAN y PSE como referentes locales.
 */
function buildExplanation(
  riskLevel: RiskLevel,
  threatType: ThreatType,
  positives: number,
  total: number,
): string {
  if (riskLevel === 'SEGURO') {
    return 'Este enlace parece seguro. No se encontraron amenazas conocidas.';
  }

  if (riskLevel === 'SOSPECHOSO') {
    if (threatType === 'phishing') {
      return `Ten cuidado, este enlace tiene señales sospechosas. ${positives} de ${total} antivirus lo marcaron como posible phishing. Te recomendamos no ingresar datos personales ni información de Nequi, Daviplata o PSE.`;
    }
    return `Ten cuidado, este enlace tiene señales sospechosas. ${positives} de ${total} antivirus detectaron actividad inusual. Te recomendamos no abrirlo.`;
  }

  // PELIGROSO
  switch (threatType) {
    case 'phishing':
      return `Este enlace es peligroso: ${positives} de ${total} antivirus lo identificaron como phishing. Es común que se usen enlaces así para suplantar a Nequi, Daviplata, DIAN o PSE. No lo abras.`;
    case 'malware':
      return `Este enlace es peligroso: ${positives} de ${total} antivirus lo identificaron como malware. Si lo abres, tu dispositivo puede infectarse. No hagas clic.`;
    case 'ransomware':
      return `Este enlace es peligroso: ${positives} de ${total} antivirus lo identificaron como ransomware. Puede cifrar tus archivos y pedir rescate. No lo abras.`;
    default:
      return `Este enlace es peligroso: ${positives} de ${total} antivirus lo identificaron como amenaza. No lo abras.`;
  }
}
