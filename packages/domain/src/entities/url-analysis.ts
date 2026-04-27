import type { RiskLevel, ThreatType } from '@ciberguardian/shared-types';

/** Entidad de análisis de URL */
export class UrlAnalysis {
  constructor(
    public readonly id: string,
    public readonly url: string,
    public readonly urlHash: string,
    public readonly userId: string,
    public readonly riskLevel: RiskLevel,
    public readonly positives: number,
    public readonly total: number,
    public readonly threatType: ThreatType,
    public readonly explanation: string,
    public readonly cached: boolean,
    public readonly analyzedAt: Date,
  ) {}
}
