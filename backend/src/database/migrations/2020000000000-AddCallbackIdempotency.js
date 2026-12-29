export class AddCallbackIdempotency2020000000000 {
  name = 'AddCallbackIdempotency2020000000000';

  async up(queryRunner) {
    const isPostgres = queryRunner.connection.options.type === 'postgres';
    if (isPostgres) {
      await queryRunner.query(`
        CREATE TABLE IF NOT EXISTS "callback_idempotency" (
          "idempotency_key" varchar(255) PRIMARY KEY,
          "created_at" timestamp NOT NULL DEFAULT now()
        )
      `);
    } else {
      await queryRunner.query(`
        CREATE TABLE IF NOT EXISTS \`callback_idempotency\` (
          \`idempotency_key\` varchar(255) NOT NULL,
          \`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (\`idempotency_key\`)
        )
      `);
    }
  }

  async down() {
    throw new Error('Down migrations are disabled to prevent accidental table drops.');
  }
}
