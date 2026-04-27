import 'dotenv/config';
import { config } from './config/env.js';
import { createApp } from './server.js';
import { createLogger } from '@ciberguardian/shared-utils';

const logger = createLogger('reports-service');
const app = createApp();

app.listen(config.REPORTS_PORT, () => {
  logger.info(
    `Reports Service escuchando en puerto ${config.REPORTS_PORT}`,
  );
});
