// Moving and deleting a block, each one commit.

import { parseDocument } from 'yaml';
import { discardEdits } from '../../editing/live';
import { type Addition, commit, utf8 } from '../../editing/repo';
import { type Env } from '../../env';
import { loadBlocks, type Page, SECTIONS, yamlOptions } from './model';

export async function moveBlock(env: Env, form: FormData, id: string) {
  const { head, blocks, texts } = await loadBlocks(env);
  const block = blocks.find((item) => item.id === id);
  if (!block) return { error: 'block-missing' };
  const [page, after] = String(form.get(`place-${id}`) ?? '').split(':') as [
    Page,
    string,
  ];
  const order = Number(form.get(`order-${id}`));
  if (
    !SECTIONS[page] ||
    !(
      after === 'end' || (SECTIONS[page] as readonly string[]).includes(after)
    ) ||
    !Number.isInteger(order) ||
    order < -99 ||
    order > 999
  )
    return { error: 'block-invalid' };
  const draft = form.get(`draft-${id}`) !== null;
  const additions: Addition[] = [];
  for (const path of [block.files.vi, block.files.en]) {
    const source = texts.find((file) => file.path === path)?.text;
    if (source === undefined) return { error: 'block-missing' };
    const doc = parseDocument(source);
    doc.set('page', page);
    doc.set('after', after);
    doc.set('order', order);
    doc.set('draft', draft);
    additions.push({ path, contents: utf8(doc.toString(yamlOptions)) });
  }
  await commit(
    env,
    head,
    { headline: `Move content block ${id}` },
    { additions },
  );
  return { notice: 'block-moved' };
}

export async function deleteBlock(env: Env, id: string) {
  const { head, blocks, texts } = await loadBlocks(env);
  const block = blocks.find((item) => item.id === id);
  if (!block) return { error: 'block-missing' };
  const files = [block.files.vi, block.files.en];
  // Only files that exist: deleting a missing one fails the whole commit.
  const present = files.filter((path) =>
    texts.some((file) => file.path === path),
  );
  await commit(
    env,
    head,
    { headline: `Delete content block ${id}` },
    { deletions: present },
  );
  await discardEdits(env, { files });
  return { notice: 'block-deleted' };
}
