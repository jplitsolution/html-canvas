import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import getConfig from '../../config/configuration.js';

const isPrivateIpv4 = (ip) => {
  const parts = ip.split('.').map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n))) return false;
  const [a, b] = parts;
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
};

const isPrivateIpv6 = (ip) => {
  const normalized = String(ip || '').toLowerCase();
  return (
    normalized === '::1' ||
    normalized === '::' ||
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe80:')
  );
};

export const isPrivateIp = (ip) => {
  const value = String(ip || '').trim();
  if (!value) return true;
  if (value.includes(':')) return isPrivateIpv6(value);
  return isPrivateIpv4(value);
};

export const hostnameLooksPrivate = (hostname) => {
  const host = String(hostname || '')
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) {
    return true;
  }
  if (isIP(host)) return isPrivateIp(host);
  return false;
};

/**
 * Production denies loopback/private targets. Local dummy chain URLs stay allowed
 * outside production so campaign funnel tests keep working.
 */
export const assertPublicHttpUrl = async (rawUrl) => {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    const err = new Error('only http/https allowed');
    err.statusCode = 400;
    throw err;
  }

  const allowPrivate = getConfig().environment !== 'production';
  if (allowPrivate) return parsed;

  if (hostnameLooksPrivate(parsed.hostname)) {
    const err = new Error('private network URLs are not allowed');
    err.statusCode = 403;
    throw err;
  }

  try {
    const records = await lookup(parsed.hostname, { all: true });
    if (!records.length || records.some((row) => isPrivateIp(row.address))) {
      const err = new Error('private network URLs are not allowed');
      err.statusCode = 403;
      throw err;
    }
  } catch (err) {
    if (err.statusCode) throw err;
    const wrapped = new Error('could not resolve URL host');
    wrapped.statusCode = 400;
    throw wrapped;
  }

  return parsed;
};
