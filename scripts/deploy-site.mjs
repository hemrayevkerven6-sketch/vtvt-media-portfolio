#!/usr/bin/env node
/**
 * Build the public site from the latest published notes and deploy it to
 * Cloudflare Pages.
 *
 *   node scripts/deploy-site.mjs
 *
 * Uses the Pages project named by CLOUDFLARE_PAGES_PROJECT (default: kerven).
 */
import { execSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const project = process.env.CLOUDFLARE_PAGES_PROJECT ?? 'kerven';

function run(command) {
  console.log(`\n$ ${command}`);
  execSync(command, { cwd: root, stdio: 'inherit' });
}

try {
  run('npm run build');
  run(`npx wrangler pages deploy dist --project-name ${project} --commit-dirty=true`);
  console.log('\nDeployed to Cloudflare Pages.');
} catch (error) {
  console.error('\nDeploy failed:', error instanceof Error ? error.message : error);
  process.exit(1);
}
