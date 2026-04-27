import 'dotenv/config';
import { config } from './config/env.js';
import { createApp } from './server.js';
import { createLogger } from '@ciberguardian/shared-utils';

const logger = createLogger('file-analysis-service');
const app = createApp();

app.listen(config.FILE_ANALYSIS_PORT, () => {
  logger.info(
    `File Analysis Service escuchando en puerto ${config.FILE_ANALYSIS_PORT}`,
  );
});
