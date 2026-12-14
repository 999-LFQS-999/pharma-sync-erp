import { getConfig } from './config.js';
import { createPgPool, createPgRepository } from './db.js';
import { createApp } from './app.js';

const config = getConfig();
const pool = createPgPool(config.databaseUrl);
const db = createPgRepository(pool);
const app = createApp({
  db,
  jwtSecret: config.jwtSecret,
  corsOrigin: config.corsOrigin,
});

app.listen(config.port, () => {
  console.log(`PharmaSync ERP API listening on port ${config.port}`);
});
