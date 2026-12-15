import { execSync } from 'node:child_process';
import type { APIRoute } from 'astro';

// The commit this build came from, read by /api/cms/deploy (worker/editing/cms.ts)
// so the owner bar can tell when a CMS save is live. Workers Builds sets
// WORKERS_CI_COMMIT_SHA; local builds fall back to git, or null.
function commit() {
  if (process.env.WORKERS_CI_COMMIT_SHA)
    return process.env.WORKERS_CI_COMMIT_SHA;
  try {
    return execSync('git rev-parse HEAD', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
  } catch {
    return null;
  }
}

export const GET: APIRoute = () =>
  new Response(JSON.stringify({ commit: commit() }), {
    headers: { 'Content-Type': 'application/json' },
  });
