/**
 * Market-wise zero-conversion alerts:
 * - operators.zero_conv_alert_enabled (boolean, default false)
 * - alert_settings table for single global Telegram / Email config
 */
export class AddMarketZeroConvAlerts2000000000001 {
  name = 'AddMarketZeroConvAlerts2000000000001';

  async up(queryRunner) {
    const isPostgres = queryRunner.connection.options.type === 'postgres';

    if (isPostgres) {
      if (!(await queryRunner.hasColumn('operators', 'zero_conv_alert_enabled'))) {
        await queryRunner.query(
          `ALTER TABLE "operators" ADD COLUMN "zero_conv_alert_enabled" boolean NOT NULL DEFAULT false`,
        );
      }

      await queryRunner.query(`
        CREATE TABLE IF NOT EXISTS "alert_settings" (
          "id" SERIAL PRIMARY KEY,
          "user_id" int NOT NULL,
          "channel" varchar(16) NOT NULL DEFAULT 'both',
          "email_to" varchar(255) NULL,
          "telegram_bot_token" varchar(255) NULL,
          "telegram_chat_id" varchar(128) NULL,
          "cooldown_minutes" int NOT NULL DEFAULT 60,
          "created_at" timestamp NOT NULL DEFAULT now(),
          "updated_at" timestamp NOT NULL DEFAULT now(),
          CONSTRAINT "UQ_alert_settings_user_id" UNIQUE ("user_id")
        )
      `);

      await queryRunner.query(
        `CREATE INDEX IF NOT EXISTS "IDX_VISIT_CAMPAIGN_CREATED_AT" ON "visits" ("campaign_id", "created_at")`,
      );
      await queryRunner.query(
        `CREATE INDEX IF NOT EXISTS "IDX_postbacks_campaign_created_at" ON "conversion_postbacks" ("campaign_id", "created_at")`,
      );
    } else {
      if (!(await queryRunner.hasColumn('operators', 'zero_conv_alert_enabled'))) {
        await queryRunner.query(
          `ALTER TABLE \`operators\` ADD COLUMN \`zero_conv_alert_enabled\` tinyint(1) NOT NULL DEFAULT 0`,
        );
      }

      await queryRunner.query(`
        CREATE TABLE IF NOT EXISTS \`alert_settings\` (
          \`id\` int NOT NULL AUTO_INCREMENT,
          \`user_id\` int NOT NULL,
          \`channel\` varchar(16) NOT NULL DEFAULT 'both',
          \`email_to\` varchar(255) NULL,
          \`telegram_bot_token\` varchar(255) NULL,
          \`telegram_chat_id\` varchar(128) NULL,
          \`cooldown_minutes\` int NOT NULL DEFAULT 60,
          \`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
          \`updated_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (\`id\`),
          UNIQUE KEY \`UQ_alert_settings_user_id\` (\`user_id\`)
        )
      `);

      for (const [table, idxName] of [
        ['visits', 'IDX_VISIT_CAMPAIGN_CREATED_AT'],
        ['conversion_postbacks', 'IDX_postbacks_campaign_created_at'],
      ]) {
        const idxRows = await queryRunner.query(
          `SELECT COUNT(*) AS cnt FROM information_schema.STATISTICS
           WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
          [table, idxName],
        );
        const cnt = Number(idxRows?.[0]?.cnt ?? idxRows?.[0]?.CNT ?? 0);
        if (!cnt) {
          await queryRunner.query(
            `CREATE INDEX \`${idxName}\` ON \`${table}\` (\`campaign_id\`, \`created_at\`)`,
          );
        }
      }
    }
  }

  async down(queryRunner) {
    const isPostgres = queryRunner.connection.options.type === 'postgres';
    if (isPostgres) {
      await queryRunner.query(`DROP INDEX IF EXISTS "IDX_postbacks_campaign_created_at"`);
      await queryRunner.query(`DROP INDEX IF EXISTS "IDX_VISIT_CAMPAIGN_CREATED_AT"`);
      await queryRunner.query(`DROP TABLE IF EXISTS "alert_settings"`);
      if (await queryRunner.hasColumn('operators', 'zero_conv_alert_enabled')) {
        await queryRunner.query(
          `ALTER TABLE "operators" DROP COLUMN "zero_conv_alert_enabled"`,
        );
      }
    } else {
      await queryRunner.query(`DROP TABLE IF EXISTS \`alert_settings\``);
      if (await queryRunner.hasColumn('operators', 'zero_conv_alert_enabled')) {
        await queryRunner.query(
          `ALTER TABLE \`operators\` DROP COLUMN \`zero_conv_alert_enabled\``,
        );
      }
    }
  }
}
