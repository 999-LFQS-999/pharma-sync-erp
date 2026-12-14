import pg from 'pg';

const { Pool } = pg;

export function createPgPool(databaseUrl) {
  return new Pool({ connectionString: databaseUrl });
}

export function createPgRepository(pool) {
  return {
    async query(text, params) {
      return pool.query(text, params);
    },
    async withTransaction(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn(client);
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
  };
}
