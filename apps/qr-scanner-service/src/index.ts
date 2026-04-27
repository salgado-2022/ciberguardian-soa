import 'dotenv/config';
import { config } from './config/env.js';
import { createApp } from './server.js';
import { createLogger } from '@ciberguardian/shared-utils';

const logger = createLogger('qr-scanner-service');
const app = createApp();

app.listen(config.QR_SCANNER_PORT, () => {
  logger.info(
    `QR Scanner Service escuchando en puerto ${config.QR_SCANNER_PORT}`,
  );
});
