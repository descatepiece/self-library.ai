import fs from 'fs';
import path from 'path';

// Determine whether to run Backend API or Frontend Web based on environment or service identity
const isExplicitWeb = process.env.SERVICE_TYPE === 'web';
const isApi =
  process.env.SERVICE_TYPE === 'api' ||
  process.env.RENDER_SERVICE_NAME?.includes('api') ||
  process.env.RENDER_EXTERNAL_URL?.includes('api') ||
  !isExplicitWeb;

const hasApiDist = fs.existsSync(path.resolve('apps/api/dist/index.js'));

if (isApi && hasApiDist) {
  console.log('[Render Start] Launching Self Library Fastify API Server...');
  await import('../apps/api/dist/index.js');
} else {
  console.log('[Render Start] Launching Self Library Web Static Server...');
  await import('./serve.mjs');
}
