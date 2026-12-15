import { DataSource } from 'typeorm';
import { env } from '../config/env.js';
import { ENTITIES } from '../database/entities/index.js';

export const AppDataSource = new DataSource({
  type: env.db.type,
  host: env.db.host,
  port: env.db.port,
  username: env.db.username,
  password: env.db.password,
  database: env.db.database,
  entities: ENTITIES,
  synchronize: env.nodeEnv !== 'production',
  logging: false,
});

export async function initDatabase() {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
    console.log(
      `[db] connected to ${env.db.type}://${env.db.host}:${env.db.port}/${env.db.database}`,
    );
  }
  return AppDataSource;
}

export function getRepo(entity) {
  if (!AppDataSource.isInitialized) {
    throw new Error('Database not initialized');
  }
  return AppDataSource.getRepository(entity);
}
