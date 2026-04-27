import 'dotenv/config';
import { config } from './config/env.js';
import { createApp } from './server.js';
import { createLogger } from '@ciberguardian/shared-utils';

const logger = createLogger('url-analysis-service');
const app = createApp();

app.listen(config.URL_ANALYSIS_PORT, () => {
  logger.info(
    `URL Analysis Service escuchando en puerto ${config.URL_ANALYSIS_PORT}`,
  );
});
