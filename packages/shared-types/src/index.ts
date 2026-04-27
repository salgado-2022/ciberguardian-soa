// ─── Enums de dominio ───

/** Nivel de riesgo clasificado por el Risk Classifier */
export type RiskLevel = 'SEGURO' | 'SOSPECHOSO' | 'PELIGROSO';

/** Tipo de amenaza detectada */
export type ThreatType = 'phishing' | 'malware' | 'ransomware' | 'qrishing' | 'vishing' | 'clean';

/** Canal por el que se recibió la URL reportada */
export type ReportChannel = 'WhatsApp' | 'Email' | 'SMS' | 'Redes Sociales' | 'Otro';

/** Ciudades colombianas con cobertura inicial */
export type ColombianCity = 'Bogotá' | 'Medellín' | 'Cali' | 'Barranquilla' | 'Bucaramanga';

// ─── DTOs de respuesta estándar ───

/** Formato estándar de error — Req 13.5 */
export interface ErrorResponseDto {
  error: { code: string; message: string };
}

/** Formato estándar de colección paginada — Req 13.6 */
export interface PaginatedResponseDto<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

// ─── DTOs de análisis ───

/** Resultado de análisis de URL — Req 3.5 */
export interface AnalysisResultDto {
  analysisId: string;
  url: string;
  riskLevel: RiskLevel;
  detections: string; // "X/Y"
  threatType: ThreatType;
  explanation: string;
  cached: boolean;
  analyzedAt: string; // ISO 8601
}

/** Resultado de análisis de archivo — Req 5.6 */
export interface FileAnalysisResultDto {
  analysisId: string;
  fileName: string;
  fileHash: string;
  riskLevel: RiskLevel;
  detections: string;
  threatType: ThreatType;
  explanation: string;
  cached: boolean;
  analyzedAt: string;
}

// ─── JWT ───

/** Payload del access token JWT RS256 (expiración: 1h) */
export interface JwtPayload {
  sub: string;      // userId (UUID)
  email: string;
  name: string;
  iat: number;
  exp: number;
}

/** Payload del refresh token JWT RS256 (expiración: 7d) */
export interface RefreshTokenPayload {
  sub: string;      // userId
  type: 'refresh';
  iat: number;
  exp: number;
}
