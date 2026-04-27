// ─── Entidades ───
export { User } from './entities/user.js';
export { UrlAnalysis } from './entities/url-analysis.js';
export { FileAnalysis } from './entities/file-analysis.js';
export { CommunityReport } from './entities/community-report.js';
export { Article } from './entities/article.js';
export { NotificationSubscription } from './entities/notification-subscription.js';
export { NotificationAlert } from './entities/notification-alert.js';

// ─── Interfaces Repository ───
export type { IUserRepository } from './repositories/user-repository.js';
export type { IUrlAnalysisRepository } from './repositories/url-analysis-repository.js';
export type { IFileAnalysisRepository } from './repositories/file-analysis-repository.js';
export type { IReportRepository, HeatmapDataDto } from './repositories/report-repository.js';
export type { IContentRepository } from './repositories/content-repository.js';
export type { INotificationSubscriptionRepository } from './repositories/notification-subscription-repository.js';
export type { INotificationAlertRepository } from './repositories/notification-alert-repository.js';
