import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';

export function signAccessToken(payload) {
  return jwt.sign(payload, env.jwt.secret, { expiresIn: env.jwt.expiresIn });
}

export function authenticate(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    const err = new Error('Unauthorized');
    err.statusCode = 401;
    return next(err);
  }
  try {
    const payload = jwt.verify(token, env.jwt.secret);
    req.user = { ...payload, id: Number(payload.id ?? payload.sub) };
    return next();
  } catch {
    const err = new Error('Invalid or expired token');
    err.statusCode = 401;
    return next(err);
  }
}

export function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return next();
  try {
    const payload = jwt.verify(token, env.jwt.secret);
    req.user = { ...payload, id: Number(payload.id ?? payload.sub) };
  } catch {
    /* ignore invalid optional token */
  }
  return next();
}

export function assertAdmin(req, _res, next) {
  const email = String(req.user?.email || '').trim().toLowerCase();
  if (!env.adminEmail || email !== env.adminEmail) {
    const err = new Error('Admin access required');
    err.statusCode = 403;
    return next(err);
  }
  return next();
}
