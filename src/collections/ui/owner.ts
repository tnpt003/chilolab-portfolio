// Download counter and the owner bar text.
import { z } from 'zod';
import { line } from '../shared';

export const downloads = z.object({
  count: line,
  source: line,
});
// Owner bar and the per-section edit buttons (Base.astro).

export const owner = z.object({
  mode: line,
  note: line,
  pending: line,
  manage: line,
  cms: line,
  editPage: line,
  edit: line,
  /** Deploy status after a CMS save; {minutes} since the commit. */
  deployBuilding: line,
  deployDone: line,
  deployReload: line,
  deploySlow: line,
  /** On-page editing (worker/editing/live.ts); {n} changes, {error} code. */
  live: z.object({
    edit: line,
    stop: line,
    hint: line,
    saved: line,
    failed: line,
    pending: line,
    publish: line,
    publishing: line,
    published: line,
    publishFailed: line,
    discard: line,
    discardConfirm: line,
    image: line,
    uploading: line,
    imageTooLarge: line,
    imageType: line,
  }),
});
// Small interface text: skip link, 404, gallery, install steps, video.
