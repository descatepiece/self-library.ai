import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

console.log('Building web frontend...');
execSync('npm --prefix apps/web run build', { stdio: 'inherit' });

const srcDist = path.resolve('apps/web/dist');
const targetDist = path.resolve('dist');

if (fs.existsSync(srcDist)) {
  fs.cpSync(srcDist, targetDist, { recursive: true });
  console.log('Successfully published build artifacts to ./dist');
}

