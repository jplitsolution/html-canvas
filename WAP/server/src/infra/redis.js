import Redis from 'ioredis';
import { env } from '../config/env.js';

let client = null;
let isReady = false;
const memoryFallback = new Map();

export function getRedisClient() {
  if (client) return client;
  client = new Redis({
    host: env.redis.host,
    port: env.redis.port,
    password: env.redis.password,
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    retryStrategy: (times) => (times > 3 ? null : Math.min(times * 200, 1000)),
  });
  client.on('ready', () => {
    isReady = true;
  });
  client.on('error', () => {
    isReady = false;
  });
  client.connect().catch(() => {
    isReady = false;
  });
  return client;
}

export async function cacheGet(key) {
  if (isReady && client) {
    try {
      const raw = await client.get(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      /* fallback */
    }
  }
  const entry = memoryFallback.get(key);
  if (!entry) return null;
  if (entry.expiresAt && entry.expiresAt < Date.now()) {
    memoryFallback.delete(key);
    return null;
  }
  return entry.value;
}

export async function cacheSet(key, value, ttlSeconds = 600) {
  if (isReady && client) {
    try {
      await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
      return;
    } catch {
      /* fallback */
    }
  }
  memoryFallback.set(key, {
    value,
    expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null,
  });
}

export async function cacheDel(key) {
  memoryFallback.delete(key);
  if (isReady && client) {
    try {
      await client.del(key);
    } catch {
      /* ignore */
    }
  }
}
