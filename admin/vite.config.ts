import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Local-only endpoint used by the admin's "Publish to site" action.
 * It rebuilds the Astro site from the current published notes and uploads the
 * result to Cloudflare Pages. Only exists while the admin runs on this machine.
 */
function deployEndpoint(): Plugin {
  const middleware = (
    req: { url?: string; method?: string },
    res: {
      statusCode: number;
      setHeader: (name: string, value: string) => void;
      end: (body?: string) => void;
    },
    next: () => void,
  ) => {
    if (!req.url?.startsWith('/api/deploy')) {
      next();
      return;
    }

    res.setHeader('content-type', 'application/json');

    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end(JSON.stringify({ ok: false, error: 'Use POST.' }));
      return;
    }

    const child = spawn(process.execPath, ['scripts/deploy-site.mjs'], {
      cwd: repoRoot,
      env: process.env,
    });

    let log = '';
    child.stdout.on('data', (chunk) => {
      log += String(chunk);
    });
    child.stderr.on('data', (chunk) => {
      log += String(chunk);
    });
    child.on('close', (code) => {
      res.statusCode = code === 0 ? 200 : 500;
      res.end(
        JSON.stringify({
          ok: code === 0,
          log: log.slice(-6000),
        }),
      );
    });
  };

  return {
    name: 'kerven-deploy',
    configureServer(server) {
      server.middlewares.use(middleware as never);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware as never);
    },
  };
}

export default defineConfig({
  plugins: [react(), deployEndpoint()],
  server: {
    port: 4320,
    host: '0.0.0.0',
  },
  preview: {
    port: 4320,
    host: '0.0.0.0',
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('@tiptap') || id.includes('prosemirror') || id.includes('lowlight')) {
            return 'editor';
          }
          if (id.includes('@supabase')) return 'supabase';
          if (id.includes('react')) return 'react';
          return 'vendor';
        },
      },
    },
  },
});
