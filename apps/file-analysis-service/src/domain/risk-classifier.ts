import { RiskLevel, ThreatType } from '@ciberguardian/shared-types';

/**
 * Resultado de la clasificación de riesgo de un archivo.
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
 * Genera explicaciones en español contextualizado para Colombia.
 *
 * @param positives Número de antivirus que marcaron el archivo como amenaza.
 * @param total Número total de antivirus que analizaron el archivo.
 * @param threatType Tipo de amenaza detectada.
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

function computeRiskLevel(positives: number): RiskLevel {
  if (positives === 0) return 'SEGURO';
  if (positives <= 4) return 'SOSPECHOSO';
  return 'PELIGROSO';
}

function inferThreatType(riskLevel: RiskLevel): ThreatType {
  return riskLevel === 'SEGURO' ? 'clean' : 'malware';
}

function buildExplanation(
  riskLevel: RiskLevel,
  threatType: ThreatType,
  positives: number,
  total: number,
): string {
  if (riskLevel === 'SEGURO') {
    return 'Este archivo parece seguro. No se encontraron amenazas conocidas.';
  }

  if (riskLevel === 'SOSPECHOSO') {
    return `Ten cuidado, este archivo tiene señales sospechosas. ${positives} de ${total} antivirus detectaron actividad inusual. Te recomendamos no abrirlo.`;
  }

  // PELIGROSO
  switch (threatType) {
    case 'malware':
      return `Este archivo es peligroso: ${positives} de ${total} antivirus lo identificaron como malware. Si lo abres, tu dispositivo puede infectarse. No lo ejecutes.`;
    case 'ransomware':
      return `Este archivo es peligroso: ${positives} de ${total} antivirus lo identificaron como ransomware. Puede cifrar tus archivos y pedir rescate. No lo abras.`;
    case 'phishing':
      return `Este archivo es peligroso: ${positives} de ${total} antivirus lo identificaron como phishing. Es común que se usen archivos así para suplantar a Nequi, Daviplata, DIAN o PSE. No lo abras.`;
    default:
      return `Este archivo es peligroso: ${positives} de ${total} antivirus lo identificaron como amenaza. No lo abras.`;
  }
}
