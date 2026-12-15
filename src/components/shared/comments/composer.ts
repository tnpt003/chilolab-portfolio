// Above the list: the box to write a new comment, a sign-in link, or the
// notice that comments are closed.
import { api, el } from './dom';
import { editor } from './editor';
import type { Section } from './types';

export function renderComposer(s: Section) {
  const { composer, copy } = s;
  composer.replaceChildren();
  if (!s.open) {
    composer.append(el('p', 'comment-as', copy.closed));
    return;
  }
  if (!s.me) {
    const link = el('a', 'button', copy.signIn);
    link.href = `${s.root.dataset.login}?return=${encodeURIComponent(`${location.pathname}#comments`)}`;
    composer.append(link);
    return;
  }
  const who = el('p', 'comment-as');
  who.append(`${copy.signedInAs} `, el('strong', '', s.me.displayName));
  const { form, area } = editor(
    s,
    '',
    copy.placeholder,
    copy.post,
    async (body) => {
      const { comment } = await api('/api/comments', {
        method: 'POST',
        body: JSON.stringify({
          project: s.project,
          version: s.version,
          body,
          locale: s.locale,
        }),
      });
      area.value = '';
      s.page = 1;
      await s.load();
      if (comment.state === 'held') return copy.heldNotice;
    },
  );
  composer.append(who, form);
}
