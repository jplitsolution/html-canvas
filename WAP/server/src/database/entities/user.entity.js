import { EntitySchema } from 'typeorm';

export const UserStatus = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  SUSPENDED: 'suspended',
};

export const User = new EntitySchema({
  name: 'User',
  tableName: 'users',
  columns: {
    id: { type: 'int', primary: true, generated: 'increment' },
    email: { type: 'varchar', length: 255, unique: true },
    password: { type: 'varchar', length: 255, select: false },
    name: { type: 'varchar', length: 255 },
    avatar: { type: 'varchar', length: 512, nullable: true },
    status: { type: 'varchar', length: 16, default: UserStatus.ACTIVE },
    createdAt: { name: 'created_at', type: 'timestamp', createDate: true },
    updatedAt: { name: 'updated_at', type: 'timestamp', updateDate: true },
  },
});
