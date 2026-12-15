import { EntitySchema } from 'typeorm';

export const Country = new EntitySchema({
  name: 'Country',
  tableName: 'countries',
  indices: [
    { name: 'IDX_COUNTRY_USER_CODE', columns: ['userId', 'code'], unique: true },
  ],
  columns: {
    id: { type: 'int', primary: true, generated: 'increment' },
    name: { type: 'varchar', length: 128 },
    code: { type: 'varchar', length: 16 },
    userId: { name: 'user_id', type: 'int' },
    createdAt: { name: 'created_at', type: 'timestamp', createDate: true },
    updatedAt: { name: 'updated_at', type: 'timestamp', updateDate: true },
  },
  relations: {
    operators: {
      type: 'one-to-many',
      target: 'Operator',
      inverseSide: 'country',
    },
  },
});
