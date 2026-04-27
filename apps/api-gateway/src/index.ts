import 'dotenv/config';
import { config } from './config/env.js';
import { createApp } from './server.js';
import { createLogger } from '@ciberguardian/shared-utils';

const logger = createLogger('api-gateway');
const app = createApp();

app.listen(config.API_GATEWAY_PORT, () => {
  logger.info(
    `API Gateway escuchando en puerto ${config.API_GATEWAY_PORT}`,
  );
});
