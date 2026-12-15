import type { Env } from '../env';

// The site repository on GitHub, read and written with CMS_GITHUB_TOKEN (a
// fine-grained token limited to this repository, Contents: read and write).
// Used by on-page editing (worker/editing/live.ts) and the admin Content page
// (worker/admin/manage-content.ts). Every write is one commit on main made with
// createCommitOnBranch, which fails instead of overwriting when main moved
// since it was read.

/** The repository the CMS saves to (public/admin/config/settings.yml, backend.repo). */
export const SITE_REPO = 'tnpt003/chilolab-portfolio';

export class RepoError extends Error {
  code: string;
  constructor(code: string, message = code) {
    super(message);
    this.code = code;
  }
}

export function toBase64(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export const fromBase64 = (value: string) =>
  Uint8Array.from(atob(value.replace(/\s/g, '')), (c) => c.charCodeAt(0));

export const utf8 = (text: string) => toBase64(new TextEncoder().encode(text));

function github(env: Env, path: string, init: RequestInit = {}) {
  if (!env.CMS_GITHUB_TOKEN)
    throw new RepoError(
      'no_token',
      'CMS_GITHUB_TOKEN is not set on the Worker.',
    );
  return fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.CMS_GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'chilolab-portfolio',
      'X-GitHub-Api-Version': '2022-11-28',
      ...init.headers,
    },
  });
}

/** The newest commit on main. */
export async function headSha(env: Env) {
  const response = await github(env, `/repos/${SITE_REPO}/git/ref/heads/main`);
  if (!response.ok)
    throw new RepoError('github', `main: HTTP ${response.status}`);
  return ((await response.json()) as { object: { sha: string } }).object.sha;
}

/** A file's bytes at a commit; null when it does not exist. */
export async function readBytes(env: Env, path: string, ref: string) {
  const response = await github(
    env,
    `/repos/${SITE_REPO}/contents/${path}?ref=${ref}`,
  );
  if (response.status === 404) return null;
  if (!response.ok)
    throw new RepoError('github', `${path}: HTTP ${response.status}`);
  const { content } = (await response.json()) as { content?: string };
  if (typeof content !== 'string')
    throw new RepoError('github', `${path}: not a file`);
  return fromBase64(content);
}

export async function readText(env: Env, path: string, ref: string) {
  const bytes = await readBytes(env, path, ref);
  return bytes && new TextDecoder().decode(bytes);
}

/** Every file path in the repository at a commit. */
export async function listFiles(env: Env, ref: string) {
  const response = await github(
    env,
    `/repos/${SITE_REPO}/git/trees/${ref}?recursive=1`,
  );
  if (!response.ok)
    throw new RepoError('github', `tree: HTTP ${response.status}`);
  const { tree } = (await response.json()) as {
    tree: { path: string; type: string }[];
  };
  return tree.filter((item) => item.type === 'blob').map((item) => item.path);
}

export type Addition = { path: string; contents: string };

/** One commit on main on top of `head`; returns its sha. */
export async function commit(
  env: Env,
  head: string,
  message: { headline: string; body?: string },
  changes: { additions?: Addition[]; deletions?: string[] },
) {
  if (!env.CMS_GITHUB_TOKEN) throw new RepoError('no_token');
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.CMS_GITHUB_TOKEN}`,
      'Content-Type': 'application/json',
      'User-Agent': 'chilolab-portfolio',
    },
    body: JSON.stringify({
      query:
        'mutation ($input: CreateCommitOnBranchInput!) { createCommitOnBranch(input: $input) { commit { oid } } }',
      variables: {
        input: {
          branch: { repositoryNameWithOwner: SITE_REPO, branchName: 'main' },
          message,
          expectedHeadOid: head,
          fileChanges: {
            additions: changes.additions ?? [],
            deletions: (changes.deletions ?? []).map((path) => ({ path })),
          },
        },
      },
    }),
  });
  const result = (await response.json().catch(() => null)) as {
    data?: { createCommitOnBranch?: { commit?: { oid?: string } } };
    errors?: { message: string }[];
  } | null;
  const sha = result?.data?.createCommitOnBranch?.commit?.oid;
  if (!response.ok || !sha) {
    console.error('commit', response.status, result?.errors);
    // Most often main moved (a CMS save) between reading and committing.
    throw new RepoError('commit_failed');
  }
  return sha;
}

/**
 * The text files of some folders on main, in one GraphQL request (the free
 * plan allows 50 outbound requests per visit, so not one per file), plus
 * main's commit. Folders that do not exist come back empty.
 */
export async function readFolders(env: Env, folders: string[]) {
  if (!env.CMS_GITHUB_TOKEN) throw new RepoError('no_token');
  const [owner, name] = SITE_REPO.split('/');
  const parts = folders
    .map(
      (folder, index) =>
        `f${index}: object(expression: ${JSON.stringify(`main:${folder}`)}) { ... on Tree { entries { name object { ... on Blob { text } } } } }`,
    )
    .join('\n');
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.CMS_GITHUB_TOKEN}`,
      'Content-Type': 'application/json',
      'User-Agent': 'chilolab-portfolio',
    },
    body: JSON.stringify({
      query: `query { repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) {
  ref(qualifiedName: "refs/heads/main") { target { oid } }
  ${parts}
} }`,
    }),
  });
  type Tree = { entries?: { name: string; object?: { text?: string } }[] };
  const result = (await response.json().catch(() => null)) as {
    data?: {
      repository?: { ref?: { target?: { oid?: string } } } & Record<
        string,
        Tree | null
      >;
    };
  } | null;
  const repo = result?.data?.repository;
  const head = repo?.ref?.target?.oid;
  if (!response.ok || !repo || !head)
    throw new RepoError('github', `folders: HTTP ${response.status}`);
  return {
    head,
    folders: folders.map((folder, index) =>
      ((repo[`f${index}`] as Tree | null)?.entries ?? [])
        .filter((entry) => typeof entry.object?.text === 'string')
        .map((entry) => ({
          path: `${folder}/${entry.name}`,
          text: entry.object!.text!,
        })),
    ),
  };
}
