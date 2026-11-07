import { execSync } from 'child_process';
import fs from 'fs';

console.log('[Build] 1. Compiling Backend API (Fastify TypeScript)...');
execSync('npm --prefix apps/api run build', { stdio: 'inherit' });

console.log('[Build] 2. Compiling Frontend Web (Vite React)...');
execSync('node scripts/build-web.mjs', { stdio: 'inherit' });

console.log('[Build] Done! Both Backend API and Web Frontend compiled successfully.');

