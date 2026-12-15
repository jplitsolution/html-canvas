import bcrypt from 'bcrypt';
import { getRepo } from '../../infra/database.js';
import { env } from '../../config/env.js';
import { User, UserStatus } from '../../database/entities/index.js';
import { signAccessToken } from '../../common/middleware/auth.middleware.js';

function sanitizeUser(user) {
  const email = String(user.email || '').toLowerCase();
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatar: user.avatar || null,
    status: user.status,
    role: env.adminEmail && email === env.adminEmail ? 'admin' : 'user',
    createdAt: user.createdAt,
  };
}

export async function registerAdmin({ email, password, name }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail || !password || password.length < 6) {
    const err = new Error('Valid email and password (min 6 chars) required');
    err.statusCode = 400;
    throw err;
  }
  if (env.adminEmail && normalizedEmail !== env.adminEmail) {
    const err = new Error('Public registration is restricted to ADMIN_EMAIL');
    err.statusCode = 403;
    throw err;
  }

  const userRepo = getRepo(User);
  const existing = await userRepo.findOne({ where: { email: normalizedEmail } });
  if (existing) {
    const err = new Error('User already exists');
    err.statusCode = 409;
    throw err;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await userRepo.save(
    userRepo.create({
      email: normalizedEmail,
      name: name?.trim() || 'Admin',
      password: hashedPassword,
      status: UserStatus.ACTIVE,
    }),
  );

  const safe = sanitizeUser(user);
  const accessToken = signAccessToken({ id: safe.id, email: safe.email, role: safe.role });
  return { user: safe, accessToken };
}

export async function login({ email, password }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail || !password) {
    const err = new Error('Email and password are required');
    err.statusCode = 400;
    throw err;
  }

  const userRepo = getRepo(User);
  const user = await userRepo
    .createQueryBuilder('u')
    .addSelect('u.password')
    .where('LOWER(u.email) = :email', { email: normalizedEmail })
    .getOne();

  if (!user || !(await bcrypt.compare(password, user.password))) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  if (user.status !== UserStatus.ACTIVE) {
    const err = new Error('Account is not active');
    err.statusCode = 403;
    throw err;
  }

  const safe = sanitizeUser(user);
  const accessToken = signAccessToken({ id: safe.id, email: safe.email, role: safe.role });
  return { user: safe, accessToken };
}

export async function getMe(userId) {
  const user = await getRepo(User).findOne({ where: { id: userId } });
  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }
  return sanitizeUser(user);
}

export async function changePassword(userId, { oldPassword, newPassword }) {
  if (!oldPassword || !newPassword || newPassword.length < 6) {
    const err = new Error('Valid oldPassword and newPassword (min 6 chars) required');
    err.statusCode = 400;
    throw err;
  }

  const userRepo = getRepo(User);
  const user = await userRepo
    .createQueryBuilder('u')
    .addSelect('u.password')
    .where('u.id = :id', { id: userId })
    .getOne();

  if (!user || !(await bcrypt.compare(oldPassword, user.password))) {
    const err = new Error('Current password is incorrect');
    err.statusCode = 400;
    throw err;
  }

  user.password = await bcrypt.hash(newPassword, 10);
  await userRepo.save(user);
  return { updated: true };
}
