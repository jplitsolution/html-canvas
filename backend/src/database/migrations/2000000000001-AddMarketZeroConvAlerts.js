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
    }
  }

  async down(queryRunner) {
    const isPostgres = queryRunner.connection.options.type === 'postgres';
    if (isPostgres) {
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
