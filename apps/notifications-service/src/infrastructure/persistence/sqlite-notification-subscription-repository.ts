import type Database from 'better-sqlite3';
import type { RiskLevel } from '@ciberguardian/shared-types';
import { NotificationSubscription } from '@ciberguardian/domain';
import type { INotificationSubscriptionRepository } from '@ciberguardian/domain';

/** Fila cruda de la tabla notification_subscriptions en SQLite */
interface SubscriptionRow {
  id: string;
  user_id: string;
  analysis_id: string;
  url: string;
  last_known_risk_level: string;
  created_at: string;
}

/**
 * Implementación SQLite del repositorio de suscripciones a notificaciones.
 * Implementa INotificationSubscriptionRepository con soporte para suscribir,
 * desuscribir, buscar por usuario y listar suscripciones activas.
 *
 * Validates: Requirements 9.1, 9.2, 9.3, 12.6
 */
export class SqliteNotificationSubscriptionRepository implements INotificationSubscriptionRepository {
  constructor(private readonly db: Database.Database) {}

  /**
   * Registra una nueva suscripción a notificaciones.
   * @param subscription Entidad NotificationSubscription a guardar.
   * @returns La suscripción persistida.
   */
  async subscribe(subscription: NotificationSubscription): Promise<NotificationSubscription> {
    this.db
      .prepare(
        `INSERT INTO notification_subscriptions (id, user_id, analysis_id, url, last_known_risk_level, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(
        subscription.id,
        subscription.userId,
        subscription.analysisId,
        subscription.url,
        subscription.lastKnownRiskLevel,
        subscription.createdAt.toISOString(),
      );

    return subscription;
  }

  /**
   * Elimina una suscripción por userId y analysisId.
   * @param userId ID del usuario.
   * @param analysisId ID del análisis.
   */
  async unsubscribe(userId: string, analysisId: string): Promise<void> {
    this.db
      .prepare('DELETE FROM notification_subscriptions WHERE user_id = ? AND analysis_id = ?')
      .run(userId, analysisId);
  }

  /**
   * Busca todas las suscripciones activas de un usuario.
   * @param userId ID del usuario.
   * @returns Lista de suscripciones del usuario.
   */
  async findByUserId(userId: string): Promise<NotificationSubscription[]> {
    const rows = this.db
      .prepare('SELECT * FROM notification_subscriptions WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as SubscriptionRow[];

    return rows.map(this.toSubscription);
  }

  /**
   * Obtiene todas las suscripciones activas del sistema.
   * Usado por CheckSubscriptionsUseCase para re-analizar URLs.
   * @returns Lista de todas las suscripciones activas.
   */
  async findActiveSubscriptions(): Promise<NotificationSubscription[]> {
    const rows = this.db
      .prepare('SELECT * FROM notification_subscriptions ORDER BY created_at DESC')
      .all() as SubscriptionRow[];

    return rows.map(this.toSubscription);
  }

  /**
   * Actualiza el nivel de riesgo conocido de una suscripción.
   * @param subscriptionId ID de la suscripción.
   * @param riskLevel Nuevo nivel de riesgo.
   */
  async updateLastKnownRiskLevel(subscriptionId: string, riskLevel: RiskLevel): Promise<void> {
    this.db
      .prepare('UPDATE notification_subscriptions SET last_known_risk_level = ? WHERE id = ?')
      .run(riskLevel, subscriptionId);
  }

  /**
   * Busca una suscripción por userId y analysisId.
   * @param userId ID del usuario.
   * @param analysisId ID del análisis.
   * @returns La suscripción encontrada o null.
   */
  async findByUserAndAnalysis(userId: string, analysisId: string): Promise<NotificationSubscription | null> {
    const row = this.db
      .prepare('SELECT * FROM notification_subscriptions WHERE user_id = ? AND analysis_id = ?')
      .get(userId, analysisId) as SubscriptionRow | undefined;

    return row ? this.toSubscription(row) : null;
  }

  /** Convierte una fila de SQLite a la entidad NotificationSubscription del dominio. */
  private toSubscription(row: SubscriptionRow): NotificationSubscription {
    return new NotificationSubscription(
      row.id,
      row.user_id,
      row.analysis_id,
      row.url,
      row.last_known_risk_level as RiskLevel,
      new Date(row.created_at),
    );
  }
}
