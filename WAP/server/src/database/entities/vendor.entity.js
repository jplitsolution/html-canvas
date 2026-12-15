import { EntitySchema } from 'typeorm';

export const Vendor = new EntitySchema({
  name: 'Vendor',
  tableName: 'vendors',
  indices: [
    { name: 'IDX_VENDOR_USER_CODE', columns: ['userId', 'code'], unique: true },
  ],
  columns: {
    id: { type: 'int', primary: true, generated: 'increment' },
    name: { type: 'varchar', length: 255 },
    code: { type: 'varchar', length: 64 },
    userId: { name: 'user_id', type: 'int' },
    active: { type: 'boolean', default: true },
    postbackUrl: { name: 'postback_url', type: 'text', nullable: true },
    allowedCallbackStatuses: { name: 'allowed_callback_statuses', type: 'text', nullable: true },
    createdAt: { name: 'created_at', type: 'timestamp', createDate: true },
    updatedAt: { name: 'updated_at', type: 'timestamp', updateDate: true },
  },
});
