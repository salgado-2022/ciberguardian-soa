import type Database from 'better-sqlite3';
import type { RiskLevel } from '@ciberguardian/shared-types';
import { NotificationAlert } from '@ciberguardian/domain';
import type { INotificationAlertRepository } from '@ciberguardian/domain';

/** Fila cruda de la tabla notification_alerts en SQLite */
interface AlertRow {
  id: string;
  user_id: string;
  subscription_id: string;
  url: string;
  previous_risk_level: string;
  new_risk_level: string;
  read: number;
  created_at: string;
}

/**
 * Implementación SQLite del repositorio de alertas de notificaciones.
 * Implementa INotificationAlertRepository con soporte para guardar
 * y buscar alertas por usuario.
 *
 * Validates: Requirements 9.5, 9.6, 12.6
 */
export class SqliteNotificationAlertRepository implements INotificationAlertRepository {
  constructor(private readonly db: Database.Database) {}

  /**
   * Persiste una alerta de cambio de nivel de riesgo.
   * @param alert Entidad NotificationAlert a guardar.
   * @returns La alerta persistida.
   */
  async save(alert: NotificationAlert): Promise<NotificationAlert> {
    this.db
      .prepare(
        `INSERT INTO notification_alerts (id, user_id, subscription_id, url, previous_risk_level, new_risk_level, read, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        alert.id,
        alert.userId,
        alert.subscriptionId,
        alert.url,
        alert.previousRiskLevel,
        alert.newRiskLevel,
        alert.read ? 1 : 0,
        alert.createdAt.toISOString(),
      );

    return alert;
  }

  /**
   * Busca todas las alertas de un usuario, ordenadas por fecha descendente.
   * @param userId ID del usuario.
   * @returns Lista de alertas del usuario.
   */
  async findByUserId(userId: string): Promise<NotificationAlert[]> {
    const rows = this.db
      .prepare('SELECT * FROM notification_alerts WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as AlertRow[];

    return rows.map(this.toAlert);
  }

  /** Convierte una fila de SQLite a la entidad NotificationAlert del dominio. */
  private toAlert(row: AlertRow): NotificationAlert {
    return new NotificationAlert(
      row.id,
      row.user_id,
      row.subscription_id,
      row.url,
      row.previous_risk_level as RiskLevel,
      row.new_risk_level as RiskLevel,
      new Date(row.created_at),
      row.read === 1,
    );
  }
}
