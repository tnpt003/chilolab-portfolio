// One comment in the list, with its buttons (reply, edit, remove, approve),
// and the reply box under a thread.
import { api, el } from './dom';
import { editor, errorText } from './editor';
import type { Comment, Section } from './types';

export function item(
  s: Section,
  comment: Comment,
  thread: Comment,
): HTMLLIElement {
  const { copy } = s;
  const li = el('li', `comment${comment.state === 'held' ? ' is-held' : ''}`);
  const article = el('article');
  const meta = el('p', 'comment-meta');
  if (comment.state === 'deleted' || comment.state === 'removed') {
    article.append(
      el(
        'p',
        'comment-placeholder',
        comment.state === 'deleted' ? copy.deleted : copy.removed,
      ),
    );
    li.append(article);
    return li;
  }
  meta.append(el('strong', '', comment.author ?? copy.formerUser));
  if (comment.owner)
    meta.append(' ', el('span', 'comment-badge', copy.authorBadge));
  if (!s.version && comment === thread) {
    const tag = comment.version
      ? Object.assign(el('a', 'comment-tag', `v${comment.version}`), {
          href: `${s.root.dataset.versionBase}${comment.version}#comments`,
        })
      : el('span', 'comment-tag is-project', copy.projectLabel);
    meta.append(' ', tag);
  }
  const time = el('time', '', s.dateFormat.format(new Date(comment.createdAt)));
  time.dateTime = comment.createdAt;
  meta.append(' · ', time);
  if (comment.editedAt) meta.append(` · ${copy.edited}`);
  const body = el('p', 'comment-body', comment.body ?? '');
  article.append(meta, body);
  if (comment.state === 'held')
    article.append(
      el(
        'p',
        'comment-held',
        comment.mine
          ? copy.held
          : `${copy.heldOther}${comment.reason ? ` (${copy[`reason_${comment.reason}`] ?? comment.reason})` : ''}`,
      ),
    );

  const actions = el('div', 'comment-actions');
  const button = (label: string, handler: () => void) => {
    const node = el('button', 'text-button', label);
    node.type = 'button';
    node.addEventListener('click', handler);
    actions.append(node);
    return node;
  };
  if (
    s.me &&
    s.open &&
    thread.state === 'published' &&
    comment.state === 'published'
  )
    button(copy.reply, () => openReply(s, li, thread, comment));
  if (comment.mine) {
    button(copy.edit, () => {
      const { form, area } = editor(
        s,
        comment.body ?? '',
        copy.placeholder,
        copy.save,
        async (text) => {
          await api(`/api/comments/${comment.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ body: text }),
          });
          await s.load();
        },
        () => form.replaceWith(body, actions),
      );
      body.replaceWith(form);
      actions.remove();
      area.focus();
    });
    button(copy.remove, async () => {
      if (!confirm(copy.confirmRemove)) return;
      try {
        await api(`/api/comments/${comment.id}`, { method: 'DELETE' });
        await s.load();
      } catch (error) {
        s.state.textContent = errorText(s, error);
      }
    });
  } else if (s.moderator) {
    if (comment.state === 'held')
      button(copy.approve, async () => {
        try {
          await api(`/api/comments/${comment.id}/approve`, {
            method: 'POST',
          });
          await s.load();
        } catch (error) {
          s.state.textContent = errorText(s, error);
        }
      });
    button(copy.removeOther, async () => {
      if (!confirm(copy.confirmRemoveOther)) return;
      try {
        await api(`/api/comments/${comment.id}`, { method: 'DELETE' });
        await s.load();
      } catch (error) {
        s.state.textContent = errorText(s, error);
      }
    });
  }
  if (actions.childElementCount) article.append(actions);
  li.append(article);
  return li;
}

function openReply(
  s: Section,
  target: HTMLLIElement,
  thread: Comment,
  to: Comment,
) {
  const { copy } = s;
  s.root.querySelector('.reply-form')?.remove();
  const mention = to !== thread && to.author ? `@${to.author} ` : '';
  const { form, area } = editor(
    s,
    mention,
    copy.replyPlaceholder,
    copy.post,
    async (body) => {
      const { comment } = await api('/api/comments', {
        method: 'POST',
        body: JSON.stringify({
          project: s.project,
          body,
          locale: s.locale,
          parentId: thread.id,
        }),
      });
      s.expanded.add(thread.id);
      await s.load();
      if (comment.state === 'held') s.state.textContent = copy.heldNotice;
    },
    () => form.remove(),
  );
  form.classList.add('reply-form');
  target.append(form);
  area.focus();
  area.setSelectionRange(area.value.length, area.value.length);
}
