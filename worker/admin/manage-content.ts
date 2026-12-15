// Admin "Nội dung" page (/admin/manage/content), WordPress-style: the owner's
// pending on-page edits with Publish/Discard, the content blocks of the
// homepage and About page (add, move, delete; Drupal-style blocks placed
// after a section), and the picture library (src/assets, upload). Blocks and
// pictures are files in the repository, written by one commit each through
// worker/editing/repo.ts; the site shows them after its build (1–3 minutes). The text
// inside a block is then edited on the page like any other (worker/editing/live.ts).
// No JavaScript, like the rest of the panel: every write is a POST to
// /admin/manage handled by contentAction().

import { discardEdits, publishEdits } from '../editing/live';
import { RepoError } from '../editing/repo';
import { type Env } from '../env';
import { addBlock, type Outcome } from './manage-content/add-block';
import { deleteBlock, moveBlock } from './manage-content/edit-blocks';
import { uploadPicture } from './manage-content/library';
import { ID } from './manage-content/model';
export { contentPage } from './manage-content/page';
export { libraryImage } from './manage-content/library';

/**
 * Handles a "content-…" action posted to /admin/manage. Returns a notice
 * code for the redirect, or a page to show (the add form with its errors).
 */
export async function contentAction(
  env: Env,
  action: string,
  form: FormData,
  back: string,
  log: (action: string, target: string, detail?: string) => Promise<void>,
): Promise<Outcome> {
  try {
    if (action === 'content-publish') {
      const { sha, count } = await publishEdits(env);
      if (!sha) return { notice: 'content-nothing' };
      await log('content-publish', `${count} chỗ sửa`, sha.slice(0, 12));
      return { notice: 'content-published' };
    }
    if (action === 'content-discard-all') {
      const count = await discardEdits(env);
      await log('content-discard', 'tất cả', `${count ?? 0} chỗ`);
      return { notice: 'content-discarded' };
    }
    if (action.startsWith('content-discard:')) {
      const key = action.slice('content-discard:'.length);
      if ((await discardEdits(env, { key })) === null)
        return { error: 'block-invalid' };
      await log('content-discard', key);
      return { notice: 'content-discarded' };
    }
    if (action === 'content-block-add') {
      const result = await addBlock(env, form, back);
      if ('notice' in result)
        await log('block-add', String(form.get('headingVi') ?? ''));
      return result;
    }
    const target = action.split(':')[1] ?? '';
    if (action.startsWith('content-block-move:') && ID.test(target)) {
      const result = await moveBlock(env, form, target);
      if ('notice' in result) await log('block-move', target);
      return result;
    }
    if (action.startsWith('content-block-delete:') && ID.test(target)) {
      const result = await deleteBlock(env, target);
      if ('notice' in result) await log('block-delete', target);
      return result;
    }
    if (action === 'content-media-upload') {
      const result = await uploadPicture(env, form);
      if ('notice' in result) await log('media-upload', 'thư viện ảnh');
      return result;
    }
    return { error: 'block-invalid' };
  } catch (error) {
    if (!(error instanceof RepoError)) throw error;
    console.error('content action', action, error.code, error.message);
    return {
      error:
        error.code === 'commit_failed'
          ? 'content-conflict'
          : error.code === 'no_token'
            ? 'content-token'
            : error.code === 'field'
              ? 'content-field'
              : 'content-github',
    };
  }
}
