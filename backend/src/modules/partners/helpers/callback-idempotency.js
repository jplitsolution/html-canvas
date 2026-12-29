import { getDataSource } from '../../../database/index.js';

export const claimCallbackIdempotency = async (idempotencyKey) => {
  const key = String(idempotencyKey || '').trim();
  if (!key) return true;
  const ds = getDataSource();
  const dbType = ds.options.type || 'postgres';
  try {
    if (dbType === 'postgres') {
      const rows = await ds.query(
        `INSERT INTO "callback_idempotency" ("idempotency_key")
         VALUES ($1)
         ON CONFLICT ("idempotency_key") DO NOTHING
         RETURNING "idempotency_key"`,
        [key],
      );
      return Array.isArray(rows) && rows.length > 0;
    }
    const result = await ds.query(
      `INSERT IGNORE INTO \`callback_idempotency\` (\`idempotency_key\`) VALUES (?)`,
      [key],
    );
    return Number(result?.affectedRows || 0) > 0;
  } catch (err) {
    console.warn(`callback idempotency DB claim failed: ${err.message}`);
    return false;
  }
};
