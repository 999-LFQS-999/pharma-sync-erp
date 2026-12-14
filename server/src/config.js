import 'dotenv/config';

export function getConfig() {
  return {
    port: Number(process.env.PORT || 4000),
    databaseUrl: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/pharmasync',
    jwtSecret: process.env.JWT_SECRET || 'dev-pharmasync-change-in-production',
    corsOrigin: process.env.CORS_ORIGIN || '*',
  };
}
