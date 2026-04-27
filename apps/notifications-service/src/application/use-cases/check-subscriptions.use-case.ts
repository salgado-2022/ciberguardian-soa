import { randomUUID } from 'node:crypto';
import type { RiskLevel } from '@ciberguardian/shared-types';
import { NotificationAlert } from '@ciberguardian/domain';
import type { INotificationAlertRepository } from '@ciberguardian/domain';
import type { SqliteNotificationSubscriptionRepository } from '../../infrastructure/persistence/sqlite-notification-subscription-repository.js';
import type { UrlAnalysisClient } from '../../infrastructure/http/url-analysis-client.js';

/** Mapa de niveles de riesgo a valores numéricos para comparación de escalación */
const RISK_LEVEL_ORDER: Record<RiskLevel, number> = {
  SEGURO: 0,
  SOSPECHOSO: 1,
  PELIGROSO: 2,
};

/** Resultado del chequeo de suscripciones */
export interface CheckResult {
  checked: number;
  alertsCreated: number;
}

/**
 * Caso de uso para verificar cambios de riesgo en URLs suscritas.
 * Re-analiza cada URL suscrita vía HTTP al URL Analysis Service,
 * compara el nuevo riskLevel con el lastKnownRiskLevel y crea alertas
 * cuando hay escalación de riesgo.
 *
 * Escalación: SEGURO→SOSPECHOSO, SEGURO→PELIGROSO, SOSPECHOSO→PELIGROSO.
 *
 * Validates: Requirements 9.4, 9.5
 */
export class CheckSubscriptionsUseCase {
  constructor(
    private readonly subscriptionRepository: SqliteNotificationSubscriptionRepository,
    private readonly alertRepository: INotificationAlertRepository,
    private readonly urlAnalysisClient: UrlAnalysisClient,
  ) {}

  /**
   * Verifica todas las suscripciones activas buscando cambios de riesgo.
   * @returns Resumen del chequeo con cantidad verificada y alertas creadas.
   */
  async execute(): Promise<CheckResult> {
    const subscriptions = await this.subscriptionRepository.findActiveSubscriptions();
    let alertsCreated = 0;

    for (const subscription of subscriptions) {
      try {
        const result = await this.urlAnalysisClient.analyzeUrl(
          subscription.url,
          subscription.userId,
        );

        const newLevel = result.riskLevel;
        const oldLevel = subscription.lastKnownRiskLevel;

        // Detectar escalación de riesgo
        if (RISK_LEVEL_ORDER[newLevel] > RISK_LEVEL_ORDER[oldLevel]) {
          const alert = new NotificationAlert(
            randomUUID(),
            subscription.userId,
            subscription.id,
            subscription.url,
            oldLevel,
            newLevel,
            new Date(),
            false,
          );

          await this.alertRepository.save(alert);
          alertsCreated++;
        }

        // Actualizar el nivel de riesgo conocido siempre que cambie
        if (newLevel !== oldLevel) {
          await this.subscriptionRepository.updateLastKnownRiskLevel(
            subscription.id,
            newLevel,
          );
        }
      } catch {
        // Si falla el re-análisis de una URL, continuar con las demás
        continue;
      }
    }

    return {
      checked: subscriptions.length,
      alertsCreated,
    };
  }
}
