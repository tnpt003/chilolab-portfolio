// Picture library: the list of pictures, one picture shown to the owner, and
// reading and uploading a picture.

import { sniff } from '../../community/files';
import { MAX_IMAGE } from '../../editing/live';
import { commit, headSha, readBytes, toBase64 } from '../../editing/repo';
import { type Env, randomToken } from '../../env';
import { button, escape } from '../manage-ui';
import { LIBRARY, UPLOAD_DIR } from './model';

export function librarySection(back: string, library: string[]) {
  const items = library
    .map(
      (path) =>
        `<li><figure><img src="/admin/manage/content/media?path=${encodeURIComponent(path)}" alt="" loading="lazy"><figcaption>${escape(path.replace(/^src\/assets\//, ''))}</figcaption></figure></li>`,
    )
    .join('');
  return `<section class="box wide" id="media"><h2>Thư viện ảnh</h2>
<p class="hint">Ảnh trong <code>src/assets</code> (trừ chứng chỉ). Ảnh tải lên vào <code>src/assets/live/</code> bằng một commit; chọn nó khi thêm khối Ảnh + chữ, hoặc thay ảnh trên trang bằng nút “Thay ảnh”.</p>
<form method="post" action="/admin/manage" enctype="multipart/form-data"><input type="hidden" name="back" value="${escape(back)}">
<label class="label" for="f-upload">Tải ảnh lên thư viện</label><input type="file" id="f-upload" name="upload" accept="image/png,image/jpeg,image/webp" required> ${button('content-media-upload', 'Tải lên')}</form>
${items ? `<ul class="media-grid">${items}</ul>` : '<p class="empty">Chưa có ảnh.</p>'}</section>`;
}

/** A picture from the library, for the panel's thumbnails. Owner only. */
export async function libraryImage(env: Env, url: URL) {
  const path = url.searchParams.get('path') ?? '';
  if (!LIBRARY.test(path) || path.includes('..'))
    return new Response('Not found', { status: 404 });
  const bytes = await readBytes(env, path, 'main').catch(() => null);
  const kind = bytes && sniff(bytes);
  if (!bytes || !kind) return new Response('Not found', { status: 404 });
  return new Response(bytes, {
    headers: {
      'Content-Type': kind.type,
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cache-Control': 'private, max-age=600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function readImage(value: File | string | null) {
  if (!value || typeof value === 'string' || !value.size) return null;
  if (value.size > MAX_IMAGE) return 'too_large' as const;
  const bytes = new Uint8Array(await value.arrayBuffer());
  const kind = sniff(bytes);
  if (!kind) return 'bad_file' as const;
  return {
    bytes,
    path: `${UPLOAD_DIR}/${new Date().toISOString().slice(0, 10)}-${randomToken(
      9,
    )
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')}.${kind.ext}`,
  };
}

export async function uploadPicture(env: Env, form: FormData) {
  const upload = await readImage(form.get('upload'));
  if (!upload) return { error: 'media-empty' };
  if (upload === 'too_large') return { error: 'media-too-large' };
  if (upload === 'bad_file') return { error: 'media-type' };
  const head = await headSha(env);
  await commit(
    env,
    head,
    { headline: `Add picture ${upload.path.split('/').pop()}` },
    { additions: [{ path: upload.path, contents: toBase64(upload.bytes) }] },
  );
  return { notice: 'media-uploaded' };
}
