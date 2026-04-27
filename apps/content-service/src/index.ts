import 'dotenv/config';
import { config } from './config/env.js';
import { createApp } from './server.js';
import { createLogger } from '@ciberguardian/shared-utils';

const logger = createLogger('content-service');
const app = createApp();

app.listen(config.CONTENT_PORT, () => {
  logger.info(
    `Content Service escuchando en puerto ${config.CONTENT_PORT}`,
  );
});
