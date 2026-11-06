import fs from 'node:fs';
import path from 'node:path';

const srcDir = path.resolve('apps/api/src');
let violations = 0;

function walk(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const rel = path.relative(srcDir, fullPath).replace(/\\/g, '/');
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      walk(fullPath);
    } else if (file.endsWith('.ts')) {
      if (rel.startsWith('repositories/') || rel === 'lib/mongo.ts' || rel === 'index.ts' || rel === 'jobs/worker.ts') {
        continue;
      }
      const content = fs.readFileSync(fullPath, 'utf8');
      if (/\.collection\s*</.test(content) || /collection\(['"]/.test(content)) {
        console.error(`[RULE VIOLATION] Direct collection access found in ${rel}`);
        violations++;
      }
    }
  }
}

walk(srcDir);

if (violations > 0) {
  console.error(`Failed: ${violations} direct raw db / collection calls found outside repositories/`);
  process.exit(1);
} else {
  console.log('✓ Raw db check passed: 0 direct collection accesses outside repositories/.');
}

