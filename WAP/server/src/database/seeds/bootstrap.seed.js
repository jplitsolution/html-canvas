import bcrypt from 'bcrypt';
import { getRepo } from '../../infra/database.js';
import { env } from '../../config/env.js';
import { Template, User, UserStatus } from '../entities/index.js';
import { PREBUILT_TEMPLATES } from './prebuilt-templates.seed.js';

export async function runBootstrapSeeds() {
  const templateRepo = getRepo(Template);
  const existingPrebuiltCount = await templateRepo.count({ where: { isPrebuilt: true } });

  if (existingPrebuiltCount === 0) {
    for (const tpl of PREBUILT_TEMPLATES) {
      await templateRepo.save(
        templateRepo.create({
          name: tpl.name,
          data: tpl.data,
          isPrebuilt: true,
          userId: null,
        }),
      );
    }
    console.log(`[seed] inserted ${PREBUILT_TEMPLATES.length} prebuilt templates`);
  }

  if (env.adminEmail) {
    const userRepo = getRepo(User);
    const existingAdmin = await userRepo.findOne({ where: { email: env.adminEmail } });
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await userRepo.save(
        userRepo.create({
          email: env.adminEmail,
          name: 'Admin',
          password: hashedPassword,
          status: UserStatus.ACTIVE,
        }),
      );
      console.log(`[seed] created default admin user (${env.adminEmail} / admin123)`);
    }
  }
}
