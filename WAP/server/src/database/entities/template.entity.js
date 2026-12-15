import { EntitySchema } from 'typeorm';

export const Template = new EntitySchema({
  name: 'Template',
  tableName: 'templates',
  columns: {
    id: { type: 'int', primary: true, generated: 'increment' },
    name: { type: 'varchar', length: 255 },
    data: { type: 'jsonb', default: () => "'{}'" },
    userId: { name: 'user_id', type: 'int', nullable: true },
    isPrebuilt: { name: 'is_prebuilt', type: 'boolean', default: false },
    createdAt: { name: 'created_at', type: 'timestamp', createDate: true },
    updatedAt: { name: 'updated_at', type: 'timestamp', updateDate: true },
  },
});
