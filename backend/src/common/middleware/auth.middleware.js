import jwt from 'jsonwebtoken';
import getConfig from '../../config/configuration.js';

function getJwtSecret() {
  const config = getConfig();
  const secret = String(config.jwt?.secret || '').trim();
  if (!secret || secret === 'fallback_secret_key') {
    throw new Error('JWT_SECRET is required');
  }
  return secret;
}

export function assertJwtSecretConfigured() {
  getJwtSecret();
}

function getJwtExpiresIn() {
  const config = getConfig();
  return config.jwt?.expiresIn || '24h';
}

/** Sign access token — payload shape: { email, sub }. */
export function signAccessToken(payload) {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: getJwtExpiresIn() });
}

/** Decode without verify. Prefer verifyToken / optionalAuthenticate. */
export function decodeToken(token) {
  try {
    return jwt.decode(token);
  } catch {
    return null;
  }
}

export function verifyToken(token) {
  const payload = jwt.verify(token, getJwtSecret());
  return {
    ...payload,
    id:
      payload.id != null
        ? Number(payload.id)
        : payload.sub != null
          ? Number(payload.sub)
          : undefined,
  };
}

function assignUser(req, payload) {
  req.user = payload;
}

const AUTH_COOKIE = 'templatecraft_auth_token';

const readCookie = (header, name) => {
  const raw = String(header || '');
  if (!raw) return '';
  for (const part of raw.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('=') || '');
  }
  return '';
};

export const readRequestToken = (req) => {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  return readCookie(req.headers.cookie, AUTH_COOKIE);
};

export const setAuthCookie = (res, token) => {
  const secure = getConfig().environment === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${AUTH_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=86400${secure}`,
  );
};

export const clearAuthCookie = (res) => {
  const secure = getConfig().environment === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${AUTH_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`,
  );
};

/** Optional Bearer JWT or auth cookie. Invalid tokens are ignored so public prebuilt reads still work. */
export function optionalAuthenticate(req, _res, next) {
  const token = readRequestToken(req);
  if (!token) {
    return next();
  }
  try {
    assignUser(req, verifyToken(token));
  } catch {
    req.user = undefined;
  }
  return next();
}

/**
 * Require Bearer JWT or auth cookie. Sets req.user with id = Number(sub).
 */
export function authenticate(req, res, next) {
  const token = readRequestToken(req);
  if (!token) {
    return res.status(401).json({
      statusCode: 401,
      error: 'Unauthorized',
      message: 'Invalid or expired token',
    });
  }
  try {
    assignUser(req, verifyToken(token));
    return next();
  } catch {
    return res.status(401).json({
      statusCode: 401,
      error: 'Unauthorized',
      message: 'Invalid or expired token',
    });
  }
}
