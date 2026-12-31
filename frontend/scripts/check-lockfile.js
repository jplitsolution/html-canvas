#!/usr/bin/env node
/**
 * Keep the frontend lockfile complete for CI and the production server
 * (Node 24 / npm 11). npm 11 can rewrite package-lock.json and drop optional
 * packages that later installs still expect.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lockPath = path.join(root, 'package-lock.json');
const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
const packages = lock.packages || {};

const required = [
  'node_modules/@emnapi/core',
  'node_modules/@emnapi/runtime',
  'node_modules/@emnapi/wasi-threads',
  'node_modules/@tailwindcss/oxide-linux-x64-gnu',
  'node_modules/@rolldown/binding-linux-x64-gnu',
];

const missing = required.filter((key) => !packages[key]);
if (missing.length) {
  console.error('frontend/package-lock.json is missing packages required for a clean install:');
  for (const key of missing) console.error(`  - ${key}`);
  console.error('');
  console.error('Repair with: cd frontend && npm run lockfile:sync');
  process.exit(1);
}

console.log('frontend/package-lock.json includes required optional packages');
