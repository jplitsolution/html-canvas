/**
 * Drop vendors.api_key — expose APIs identify vendors by vendorId in the URL.
 */
export class DropVendorApiKey2030000000000 {
  name = 'DropVendorApiKey2030000000000';

  async up(queryRunner) {
    const isPostgres = queryRunner.connection.options.type === 'postgres';

    if (isPostgres) {
      await queryRunner.query(`DROP INDEX IF EXISTS "IDX_VENDOR_API_KEY"`);
      if (await queryRunner.hasColumn('vendors', 'api_key')) {
        await queryRunner.query(`ALTER TABLE "vendors" DROP COLUMN "api_key"`);
      }
    } else {
      const idxRows = await queryRunner.query(
        `SELECT COUNT(*) AS cnt FROM information_schema.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'vendors' AND INDEX_NAME = 'IDX_VENDOR_API_KEY'`,
      );
      const idxCnt = Number(idxRows?.[0]?.cnt ?? idxRows?.[0]?.CNT ?? 0);
      if (idxCnt) {
        await queryRunner.query(`DROP INDEX \`IDX_VENDOR_API_KEY\` ON \`vendors\``);
      }
      if (await queryRunner.hasColumn('vendors', 'api_key')) {
        await queryRunner.query(`ALTER TABLE \`vendors\` DROP COLUMN \`api_key\``);
      }
    }
  }

  async down() {
    throw new Error('Down migrations are disabled to prevent accidental table drops.');
  }
}
