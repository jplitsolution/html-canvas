import { EntitySchema } from 'typeorm';

export const Operator = new EntitySchema({
  name: 'Operator',
  tableName: 'operators',
  indices: [
    { name: 'IDX_OPERATOR_COUNTRY_CODE', columns: ['countryId', 'code'], unique: true },
  ],
  columns: {
    id: { type: 'int', primary: true, generated: 'increment' },
    name: { type: 'varchar', length: 128 },
    code: { type: 'varchar', length: 64 },
    countryId: { name: 'country_id', type: 'int' },
    userId: { name: 'user_id', type: 'int' },
    zeroConvAlertEnabled: { name: 'zero_conv_alert_enabled', type: 'boolean', default: false },
    createdAt: { name: 'created_at', type: 'timestamp', createDate: true },
    updatedAt: { name: 'updated_at', type: 'timestamp', updateDate: true },
  },
  relations: {
    country: {
      type: 'many-to-one',
      target: 'Country',
      joinColumn: { name: 'country_id' },
      onDelete: 'CASCADE',
    },
    campaigns: {
      type: 'one-to-many',
      target: 'Campaign',
      inverseSide: 'operatorEntity',
    },
  },
});
