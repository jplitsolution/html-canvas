/**
 * Store chargeAmount and chargeStatus from operator billing callbacks on conversion_postbacks.
 */
export class AddChargeFieldsOnPostbacks2000000000000 {
  name = 'AddChargeFieldsOnPostbacks2000000000000';

  async up(queryRunner) {
    const isPostgres = queryRunner.connection.options.type === 'postgres';
    if (!(await queryRunner.hasTable('conversion_postbacks'))) return;

    const hasAmount = await queryRunner.hasColumn('conversion_postbacks', 'charge_amount');
    const hasStatus = await queryRunner.hasColumn('conversion_postbacks', 'charge_status');

    if (isPostgres) {
      if (!hasAmount) {
        await queryRunner.query(`
          ALTER TABLE "conversion_postbacks"
          ADD COLUMN "charge_amount" varchar(64)
        `);
      }
      if (!hasStatus) {
        await queryRunner.query(`
          ALTER TABLE "conversion_postbacks"
          ADD COLUMN "charge_status" varchar(64)
        `);
      }
    } else {
      if (!hasAmount) {
        await queryRunner.query(`
          ALTER TABLE \`conversion_postbacks\`
          ADD COLUMN \`charge_amount\` varchar(64) NULL
        `);
      }
      if (!hasStatus) {
        await queryRunner.query(`
          ALTER TABLE \`conversion_postbacks\`
          ADD COLUMN \`charge_status\` varchar(64) NULL
        `);
      }
    }
  }

  async down(queryRunner) {
    const isPostgres = queryRunner.connection.options.type === 'postgres';
    if (!(await queryRunner.hasTable('conversion_postbacks'))) return;

    const hasAmount = await queryRunner.hasColumn('conversion_postbacks', 'charge_amount');
    const hasStatus = await queryRunner.hasColumn('conversion_postbacks', 'charge_status');

    if (isPostgres) {
      if (hasAmount) {
        await queryRunner.query(`ALTER TABLE "conversion_postbacks" DROP COLUMN "charge_amount"`);
      }
      if (hasStatus) {
        await queryRunner.query(`ALTER TABLE "conversion_postbacks" DROP COLUMN "charge_status"`);
      }
    } else {
      if (hasAmount) {
        await queryRunner.query(`ALTER TABLE \`conversion_postbacks\` DROP COLUMN \`charge_amount\``);
      }
      if (hasStatus) {
        await queryRunner.query(`ALTER TABLE \`conversion_postbacks\` DROP COLUMN \`charge_status\``);
      }
    }
  }
}
