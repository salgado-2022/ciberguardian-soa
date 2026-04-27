import type { RiskLevel } from '@ciberguardian/shared-types';

/** Entidad de alerta de cambio de nivel de riesgo */
export class NotificationAlert {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly subscriptionId: string,
    public readonly url: string,
    public readonly previousRiskLevel: RiskLevel,
    public readonly newRiskLevel: RiskLevel,
    public readonly createdAt: Date,
    public readonly read: boolean,
  ) {}
}
