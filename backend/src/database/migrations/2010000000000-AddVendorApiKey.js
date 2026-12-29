/**
 * vendors.api_key — required credential for DCB / Orange / Asiacell expose APIs.
 */
export class AddVendorApiKey2010000000000 {
  name = 'AddVendorApiKey2010000000000';

  async up(queryRunner) {
    const isPostgres = queryRunner.connection.options.type === 'postgres';

    if (isPostgres) {
      if (!(await queryRunner.hasColumn('vendors', 'api_key'))) {
        await queryRunner.query(
          `ALTER TABLE "vendors" ADD COLUMN "api_key" varchar(64) NULL`,
        );
      }
      await queryRunner.query(`
        UPDATE "vendors"
        SET "api_key" = md5(random()::text || clock_timestamp()::text || id::text)
        WHERE "api_key" IS NULL OR "api_key" = ''
      `);
      await queryRunner.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS "IDX_VENDOR_API_KEY"
        ON "vendors" ("api_key")
      `);
    } else {
      if (!(await queryRunner.hasColumn('vendors', 'api_key'))) {
        await queryRunner.query(
          `ALTER TABLE \`vendors\` ADD COLUMN \`api_key\` varchar(64) NULL`,
        );
      }
      await queryRunner.query(`
        UPDATE \`vendors\`
        SET \`api_key\` = MD5(CONCAT(UUID(), id, RAND()))
        WHERE \`api_key\` IS NULL OR \`api_key\` = ''
      `);
      const idxRows = await queryRunner.query(
        `SELECT COUNT(*) AS cnt FROM information_schema.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'vendors' AND INDEX_NAME = 'IDX_VENDOR_API_KEY'`,
      );
      const cnt = Number(idxRows?.[0]?.cnt ?? idxRows?.[0]?.CNT ?? 0);
      if (!cnt) {
        await queryRunner.query(
          `CREATE UNIQUE INDEX \`IDX_VENDOR_API_KEY\` ON \`vendors\` (\`api_key\`)`,
        );
      }
    }
  }

  async down() {
    throw new Error('Down migrations are disabled to prevent accidental table drops.');
  }
}
