import 'dotenv/config';
import { config } from './config/env.js';
import { createApp } from './server.js';
import { createLogger } from '@ciberguardian/shared-utils';

const logger = createLogger('notifications-service');
const app = createApp();

app.listen(config.NOTIFICATIONS_PORT, () => {
  logger.info(
    `Notifications Service escuchando en puerto ${config.NOTIFICATIONS_PORT}`,
  );
});
