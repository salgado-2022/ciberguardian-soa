import type { NotificationSubscription } from '../entities/notification-subscription.js';

/** Interfaz Repository para la entidad NotificationSubscription */
export interface INotificationSubscriptionRepository {
  subscribe(subscription: NotificationSubscription): Promise<NotificationSubscription>;
  unsubscribe(userId: string, analysisId: string): Promise<void>;
  findByUserId(userId: string): Promise<NotificationSubscription[]>;
  findActiveSubscriptions(): Promise<NotificationSubscription[]>;
}
