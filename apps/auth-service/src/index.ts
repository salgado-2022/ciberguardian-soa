import 'dotenv/config';
import { config } from './config/env.js';
import { createApp } from './server.js';
import { createLogger } from '@ciberguardian/shared-utils';

const logger = createLogger('auth-service');
const app = createApp();

app.listen(config.AUTH_SERVICE_PORT, () => {
  logger.info(
    `Auth Service escuchando en puerto ${config.AUTH_SERVICE_PORT}`,
  );
});
