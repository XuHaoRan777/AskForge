import type { INestApplication } from '@nestjs/common';
import compression = require('compression');

export function enableResponseCompression(app: Pick<INestApplication, 'use'>) {
  app.use(compression());
}
