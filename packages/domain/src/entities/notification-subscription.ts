import type { RiskLevel } from '@ciberguardian/shared-types';

/** Entidad de suscripción a notificaciones de cambio de riesgo */
export class NotificationSubscription {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly analysisId: string,
    public readonly url: string,
    public readonly lastKnownRiskLevel: RiskLevel,
    public readonly createdAt: Date,
  ) {}
}
