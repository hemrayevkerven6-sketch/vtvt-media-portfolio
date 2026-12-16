/**
 * Deploying the public site happens in two ways:
 *  1. Locally, through the admin's own dev/preview server (`/api/deploy`), which
 *     rebuilds the Astro site and uploads it to Cloudflare Pages.
 *  2. Remotely, through a Cloudflare Pages deploy hook if one is configured.
 */
const hook = import.meta.env.VITE_DEPLOY_HOOK_URL as string | undefined;

export const deployHookConfigured = Boolean(hook);

interface LocalDeployResponse {
  ok: boolean;
  log?: string;
}

function lastLines(log: string | undefined, count: number): string {
  if (!log) return '';
  return log
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .slice(-count)
    .join(' ');
}

async function localDeploy(): Promise<void> {
  const response = await fetch('/api/deploy', { method: 'POST' });
  const type = response.headers.get('content-type') ?? '';

  if (!type.includes('application/json')) {
    throw new Error('local-deploy-unavailable');
  }

  const data = (await response.json()) as LocalDeployResponse;
  if (!response.ok || !data.ok) {
    throw new Error(lastLines(data.log, 4) || `Deploy failed (${response.status}).`);
  }
}

async function hookDeploy(): Promise<void> {
  if (!hook) throw new Error('No deploy method is configured.');
  const response = await fetch(hook, { method: 'POST' });
  if (!response.ok) throw new Error(`Deploy hook returned ${response.status}.`);
}

export async function triggerRebuild(): Promise<void> {
  try {
    await localDeploy();
    return;
  } catch (error) {
    if (error instanceof Error && error.message === 'local-deploy-unavailable' && hook) {
      await hookDeploy();
      return;
    }
    throw error;
  }
}
