// Do not allow the local-build-only KV configuration to reach Cloudflare.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const kvId = process.env.VINEXT_KV_NAMESPACE_ID?.trim();
if (
  process.env.VINEXT_LOCAL_BUILD === '1' ||
  process.env.VINEXT_DEPLOY_APPROVED !== '1' ||
  !/^[0-9a-f]{32}$/i.test(kvId ?? '')
) {
  console.error('Pilot deployment blocked: Bill approval and the verified existing VINEXT_KV_NAMESPACE_ID are required; local-only mode must be off.');
  process.exit(1);
}

const cli = fileURLToPath(new URL('../node_modules/@vinext/cloudflare/dist/cli.js', import.meta.url));
const result = spawnSync(process.execPath, [cli, 'deploy', ...process.argv.slice(2)], { stdio: 'inherit' });
if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
