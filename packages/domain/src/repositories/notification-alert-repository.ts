import type { NotificationAlert } from '../entities/notification-alert.js';

/** Interfaz Repository para la entidad NotificationAlert */
export interface INotificationAlertRepository {
  save(alert: NotificationAlert): Promise<NotificationAlert>;
  findByUserId(userId: string): Promise<NotificationAlert[]>;
}
