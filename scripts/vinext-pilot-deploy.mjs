// The namespace is pinned by cloudflare.config.ts. Separate deployment approval is still required.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

if (
  process.env.VINEXT_LOCAL_BUILD === '1' ||
  process.env.VINEXT_DEPLOY_APPROVED !== '1'
) {
  console.error('Pilot deployment blocked: separate Bill approval is required; local-only mode must be off. The verified KV namespace is pinned in cloudflare.config.ts.');
  process.exit(1);
}

const cli = fileURLToPath(new URL('../node_modules/@vinext/cloudflare/dist/cli.js', import.meta.url));
const result = spawnSync(process.execPath, [cli, 'deploy', ...process.argv.slice(2)], { stdio: 'inherit' });
if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
