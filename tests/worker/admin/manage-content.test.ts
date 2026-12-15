// The admin Content page (worker/admin/manage-content.ts): pending on-page edits,
// content blocks and the picture library, written to GitHub as commits.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from 'yaml';
import { bucket, setup } from '../harness.ts';

const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4,
]);

type Mutation = {
  variables: {
    input: {
      expectedHeadOid: string;
      message: { headline: string };
      fileChanges: {
        additions: { path: string; contents: string }[];
        deletions: { path: string }[];
      };
    };
  };
};

/** A fake GitHub holding some files on main, recording commits. */
function fakeGitHub(files: Record<string, string>) {
  const commits: Mutation[] = [];
  const stub = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url === 'https://api.github.com/graphql') {
      const body = JSON.parse(String(init?.body));
      if (body.query.startsWith('mutation')) {
        commits.push(body);
        return Response.json({
          data: { createCommitOnBranch: { commit: { oid: 'new1' } } },
        });
      }
      // readFolders: one aliased Tree per folder.
      const repository: Record<string, unknown> = {
        ref: { target: { oid: 'head1' } },
      };
      for (const [, alias, folder] of body.query.matchAll(
        /(f\d+): object\(expression: "main:([^"]+)"\)/g,
      )) {
        const entries = Object.entries(files)
          .filter(([path]) => path.startsWith(`${folder}/`))
          .map(([path, text]) => ({
            name: path.slice(folder.length + 1),
            object: { text },
          }));
        repository[alias] = entries.length ? { entries } : null;
      }
      return Response.json({ data: { repository } });
    }
    if (url.endsWith('/git/ref/heads/main'))
      return Response.json({ object: { sha: 'head1' } });
    if (url.includes('/git/trees/'))
      return Response.json({
        tree: [
          ...Object.keys(files),
          'src/assets/pet-desktop/pet-battle-hub.png',
          'src/assets/certificates/toeic.png',
        ].map((path) => ({ path, type: 'blob' })),
      });
    const file = /\/contents\/([^?]+)\?ref=/.exec(url)?.[1];
    if (file === 'src/assets/pet-desktop/pet-battle-hub.png')
      return Response.json({ content: Buffer.from(PNG).toString('base64') });
    throw new Error(`unexpected ${url}`);
  }) as typeof fetch;
  return { commits, stub };
}

async function panel(files: Record<string, string> = {}) {
  const t = setup({ env: { BACKUPS: bucket() } });
  const owner = await t.session(t.addUser('owner@example.com', 'owner'));
  const github = fakeGitHub(files);
  globalThis.fetch = github.stub;
  const act = (fields: Record<string, string | File>) => {
    const form = new FormData();
    form.set('back', '/admin/manage/content');
    for (const [key, value] of Object.entries(fields)) form.set(key, value);
    return t.call('/admin/manage', { cookie: owner, form });
  };
  return { t, owner, github, act };
}

const decode = (contents: string) =>
  Buffer.from(contents, 'base64').toString('utf8');

test('the Content page lists pending edits, blocks and the picture library', async () => {
  const { t, owner } = await panel({
    'src/content/blocks/vi/chao-ab12.yml':
      'id: chao-ab12\nlocale: vi\npage: home\nafter: projects\norder: 1\ndraft: false\ntype: text\nheading: Chào\ntext: Một đoạn\n',
    'src/content/blocks/en/chao-ab12.yml':
      'id: chao-ab12\nlocale: en\npage: home\nafter: projects\norder: 1\ndraft: false\ntype: text\nheading: Hello\ntext: A paragraph\n',
  });
  t.db
    .prepare(
      "INSERT INTO live_edits (file, path, kind, value) VALUES ('src/content/ui/vi.yml', 'site.title', 'text', 'Tiêu đề <mới>')",
    )
    .run();
  const response = await t.call('/admin/manage/content', { cookie: owner });
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Tiêu đề &lt;mới&gt;/);
  assert.match(html, /Xuất bản 1 thay đổi/);
  assert.match(html, /id="block-chao-ab12"/);
  assert.match(html, /Hello/);
  assert.match(html, /Trang chủ → sau “Dự án”/);
  assert.match(
    html,
    /media\?path=src%2Fassets%2Fpet-desktop%2Fpet-battle-hub\.png/,
  );
  // Certificates never show in the library.
  assert.doesNotMatch(html, /certificates/);
  assert.match(
    response.headers.get('Content-Security-Policy') ?? '',
    /img-src 'self' data:/,
  );
});

test('the Content page is owner only', async () => {
  const { t } = await panel();
  const member = await t.session(t.addUser('member@example.com'));
  assert.equal(
    (await t.call('/admin/manage/content', { cookie: member })).status,
    403,
  );
  assert.equal(
    (await t.call('/admin/manage/content/media?path=src/assets/a.png')).status,
    302,
  );
});

test('library pictures: owner thumbnails, never certificates or other files', async () => {
  const { t, owner } = await panel();
  const ok = await t.call(
    '/admin/manage/content/media?path=src/assets/pet-desktop/pet-battle-hub.png',
    { cookie: owner },
  );
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('Content-Type'), 'image/png');
  for (const path of [
    'src/assets/certificates/toeic.png',
    'src/assets/../../wrangler.jsonc',
    'worker/env.ts',
  ])
    assert.equal(
      (
        await t.call(
          `/admin/manage/content/media?path=${encodeURIComponent(path)}`,
          { cookie: owner },
        )
      ).status,
      404,
      path,
    );
});

test('adding a picture block commits both languages and the picture', async () => {
  const { act, github } = await panel();
  const response = await act({
    do: 'content-block-add',
    type: 'media',
    place: 'about:skills',
    headingVi: 'Chú mèo   mới',
    headingEn: 'The new cat',
    textVi: 'Một đoạn\nngắn',
    textEn: 'A short paragraph',
    imageAltVi: 'Mèo ngồi',
    imageAltEn: 'A sitting cat',
    image: new File([PNG], 'cat.png'),
    button1LabelVi: 'Tải về',
    button1LabelEn: 'Download',
    button1HrefVi: '/pet-desktop',
    button1HrefEn: '/en/pet-desktop',
  });
  assert.equal(response.status, 303);
  assert.match(response.headers.get('Location')!, /notice=block-added/);
  assert.equal(github.commits.length, 1);
  const { input } = github.commits[0]!.variables;
  assert.equal(input.expectedHeadOid, 'head1');
  const files = Object.fromEntries(
    input.fileChanges.additions.map((file) => [file.path, file.contents]),
  );
  const picture = Object.keys(files).find((path) =>
    path.startsWith('src/assets/live/'),
  )!;
  assert.match(picture, /^src\/assets\/live\/\d{4}-\d\d-\d\d-[a-z0-9]+\.png$/);
  const vi = Object.keys(files).find((path) =>
    /^src\/content\/blocks\/vi\/chu-meo-moi-[a-z0-9]+\.yml$/.test(path),
  )!;
  assert.ok(vi, Object.keys(files).join(', '));
  const data = parse(decode(files[vi]!));
  assert.deepEqual(data, {
    id: vi.split('/').pop()!.replace('.yml', ''),
    locale: 'vi',
    page: 'about',
    after: 'skills',
    order: 1,
    draft: false,
    type: 'media',
    heading: 'Chú mèo mới',
    text: 'Một đoạn ngắn',
    image: `../../../assets/live/${picture.split('/').pop()}`,
    imageAlt: 'Mèo ngồi',
    buttons: [{ label: 'Tải về', href: '/pet-desktop' }],
  });
  const en = parse(decode(files[vi.replace('/vi/', '/en/')]!));
  assert.equal(en.heading, 'The new cat');
  assert.equal(en.buttons[0].href, '/en/pet-desktop');
});

test('a block with problems is not committed; the form comes back with them', async () => {
  const { act, github } = await panel();
  const response = await act({
    do: 'content-block-add',
    type: 'cards',
    place: 'home:hero',
    headingVi: 'Chỉ tiếng Việt',
    card1TitleVi: 'Một',
    card1TitleEn: 'One',
    card1TextVi: 'A',
    card1TextEn: 'B',
    card1HrefVi: 'javascript:alert(1)',
    card1HrefEn: '/en',
  });
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Tiêu đề: cần cả tiếng Việt và tiếng Anh/);
  assert.match(html, /Danh sách thẻ cần 2 đến 4 thẻ/);
  assert.match(html, /Thẻ 1 \(VI\): link phải bắt đầu/);
  // What was typed is kept.
  assert.match(html, /value="Chỉ tiếng Việt"/);
  assert.equal(github.commits.length, 0);

  const bad = await act({
    do: 'content-block-add',
    type: 'text',
    place: 'home:nowhere',
    headingVi: 'A',
    headingEn: 'B',
    textVi: 'C',
    textEn: 'D',
  });
  assert.match(await bad.text(), /Chọn vị trí/);
  assert.equal(github.commits.length, 0);
});

test('moving and deleting a block change both language files', async () => {
  const block = (lang: string) =>
    `# kept comment\nid: chao-ab12\nlocale: ${lang}\npage: home\nafter: projects\norder: 1\ndraft: false\ntype: text\nheading: Hi\ntext: T\n`;
  const { t, act, github } = await panel({
    'src/content/blocks/vi/chao-ab12.yml': block('vi'),
    'src/content/blocks/en/chao-ab12.yml': block('en'),
  });
  const moved = await act({
    do: 'content-block-move:chao-ab12',
    'place-chao-ab12': 'about:end',
    'order-chao-ab12': '3',
    'draft-chao-ab12': 'on',
  });
  assert.match(moved.headers.get('Location')!, /notice=block-moved/);
  const changed = github.commits[0]!.variables.input.fileChanges.additions;
  assert.equal(changed.length, 2);
  const text = decode(changed[0]!.contents);
  assert.match(text, /^# kept comment\n/);
  assert.deepEqual(
    (({ page, after, order, draft }) => ({ page, after, order, draft }))(
      parse(text),
    ),
    { page: 'about', after: 'end', order: 3, draft: true },
  );

  t.db
    .prepare(
      "INSERT INTO live_edits (file, path, kind, value) VALUES ('src/content/blocks/en/chao-ab12.yml', 'heading', 'text', 'Hey')",
    )
    .run();
  const deleted = await act({ do: 'content-block-delete:chao-ab12' });
  assert.match(deleted.headers.get('Location')!, /notice=block-deleted/);
  assert.deepEqual(github.commits[1]!.variables.input.fileChanges.deletions, [
    { path: 'src/content/blocks/vi/chao-ab12.yml' },
    { path: 'src/content/blocks/en/chao-ab12.yml' },
  ]);
  // The block's pending on-page edits go with it.
  assert.equal(
    t.db.prepare('SELECT COUNT(*) AS n FROM live_edits').get()!.n,
    0,
  );

  const missing = await act({ do: 'content-block-delete:nope' });
  assert.match(missing.headers.get('Location')!, /notice=block-missing/);
});

test('publishing and discarding pending edits from the panel', async () => {
  const { t, act, github } = await panel({});
  const files: Record<string, string> = {
    'src/content/ui/vi.yml': 'site:\n  title: Old\n',
  };
  const base = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const file = /\/contents\/([^?]+)\?ref=head1$/.exec(String(input))?.[1];
    if (file && files[file])
      return Response.json({
        content: Buffer.from(files[file]).toString('base64'),
      });
    return base(input, init);
  }) as typeof fetch;
  const add = (value: string) =>
    t.db
      .prepare(
        "INSERT OR REPLACE INTO live_edits (file, path, kind, value) VALUES ('src/content/ui/vi.yml', 'site.title', 'text', ?)",
      )
      .run(value);

  add('New');
  const discarded = await act({
    do: 'content-discard:src/content/ui/vi.yml#site.title',
  });
  assert.match(discarded.headers.get('Location')!, /notice=content-discarded/);
  assert.equal(
    t.db.prepare('SELECT COUNT(*) AS n FROM live_edits').get()!.n,
    0,
  );

  const nothing = await act({ do: 'content-publish' });
  assert.match(nothing.headers.get('Location')!, /notice=content-nothing/);

  add('New');
  const published = await act({ do: 'content-publish' });
  assert.match(published.headers.get('Location')!, /notice=content-published/);
  const [file] = github.commits[0]!.variables.input.fileChanges.additions;
  assert.equal(decode(file!.contents), 'site:\n  title: New\n');
  const log = t.db
    .prepare("SELECT action FROM admin_log WHERE action LIKE 'content-%'")
    .all();
  assert.deepEqual(
    log.map((row) => (row as { action: string }).action),
    ['content-discard', 'content-publish'],
  );
});

test('a commit refused because main moved says so', async () => {
  const { act } = await panel();
  const base = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (
      String(input) === 'https://api.github.com/graphql' &&
      String(init?.body).startsWith('{"query":"mutation')
    )
      return Response.json({ errors: [{ message: 'Expected head' }] });
    return base(input, init);
  }) as typeof fetch;
  const response = await act({
    do: 'content-media-upload',
    upload: new File([PNG], 'a.png'),
  });
  assert.match(response.headers.get('Location')!, /notice=content-conflict/);
});
