import fs from 'fs';
import path from 'path';

// Determine whether to run Backend API or Frontend Web based on environment or build presence
const isExplicitApi = process.env.SERVICE_TYPE === 'api';
const isExplicitWeb = process.env.SERVICE_TYPE === 'web';

const hasApiDist = fs.existsSync(path.resolve('apps/api/dist/index.js'));
const hasWebDist = fs.existsSync(path.resolve('dist/index.html'));

if (isExplicitApi || (!isExplicitWeb && hasApiDist && !hasWebDist)) {
  console.log('[Render Start] Launching Self Library API Server...');
  await import('../apps/api/dist/index.js');
} else {
  console.log('[Render Start] Launching Self Library Web Static Server...');
  await import('./serve.mjs');
}

