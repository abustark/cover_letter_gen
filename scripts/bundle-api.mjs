#!/usr/bin/env node
/**
 * Single-source-of-truth bundler check script.
 *
 * Vercel serverless functions in `api/` must remain 100% self-contained with zero
 * relative imports. This script verifies that invariant and reports bundle sizes.
 */

import fs from 'fs';
import path from 'path';

const API_DIR = path.resolve('api');
const files = fs.readdirSync(API_DIR).filter((f) => f.endsWith('.ts'));

let ok = true;
for (const file of files) {
  const full = path.join(API_DIR, file);
  const src = fs.readFileSync(full, 'utf8');
  const relImports = src.match(/from\s+['"]\.\.?\/[^'"]+['"]/g) || [];
  if (relImports.length > 0) {
    console.error(`ERROR: ${file} has relative imports (breaks Vercel bundling):`, relImports);
    ok = false;
  } else {
    console.log(`OK: api/${file} (${Math.round(src.length / 1024)} KB, self-contained)`);
  }
}

if (!ok) process.exit(1);
