import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BRAND_CONFIG_PATH = path.resolve(__dirname, '../../../branding/brand.config.json');

let cached = null;

export function getBrandConfig() {
  if (cached) return cached;
  try {
    const raw = fs.readFileSync(BRAND_CONFIG_PATH, 'utf-8');
    cached = JSON.parse(raw);
    return cached;
  } catch {
    return {
      brand: { name: 'WAP Manager' },
      partner: { enabled: false },
    };
  }
}

export function getBrandName() {
  const cfg = getBrandConfig();
  return cfg?.brand?.name || 'WAP Manager';
}
