// Loading a page of comments: the count, the threads with their replies
// (folded after a few), and the previous/next buttons.
import { renderComposer } from './composer';
import { api, el, fill } from './dom';
import { item } from './item';
import { VISIBLE_REPLIES, type Page, type Section } from './types';

function renderPages(s: Section, data: Page) {
  const { copy, pages } = s;
  pages.replaceChildren();
  pages.hidden = data.pages <= 1;
  if (data.pages <= 1) return;
  const go = (target: number) => async () => {
    s.page = target;
    await s.load();
    s.heading.focus();
    s.root.scrollIntoView({ block: 'start' });
  };
  const prev = el('button', 'text-button', `‹ ${copy.previous}`);
  const next = el('button', 'text-button', `${copy.next} ›`);
  prev.type = next.type = 'button';
  prev.disabled = data.page <= 1;
  next.disabled = data.page >= data.pages;
  prev.addEventListener('click', go(data.page - 1));
  next.addEventListener('click', go(data.page + 1));
  const label = el(
    'span',
    '',
    fill(copy.pageOf, { page: data.page, pages: data.pages }),
  );
  label.setAttribute('aria-current', 'page');
  pages.append(prev, label, next);
}

export async function load(s: Section): Promise<void> {
  const { copy } = s;
  const query = new URLSearchParams({
    project: s.project,
    page: String(s.page),
  });
  if (s.version) query.set('version', s.version);
  try {
    const data = (await api(`/api/comments?${query}`)) as Page;
    s.moderator = data.moderator;
    if (data.maxLength) s.maxLength = data.maxLength;
    if (s.open !== (data.open !== false)) {
      s.open = data.open !== false;
      renderComposer(s);
    }
    if (data.page > data.pages && s.page > 1) {
      s.page = data.pages;
      return load(s);
    }
    s.count.textContent = data.total
      ? fill(data.total === 1 ? copy.countOne : copy.count, {
          n: data.total,
        })
      : '';
    s.list.replaceChildren(
      ...data.comments.map((thread) => {
        const li = item(s, thread, thread);
        const replies = thread.replies ?? [];
        if (replies.length) {
          const ol = el('ol', 'comment-replies');
          const open = s.expanded.has(thread.id);
          replies.forEach((reply, index) => {
            const child = item(s, reply, thread);
            if (!open && index >= VISIBLE_REPLIES) child.hidden = true;
            ol.append(child);
          });
          li.append(ol);
          if (replies.length > VISIBLE_REPLIES) {
            const toggle = el(
              'button',
              'text-button replies-toggle',
              open
                ? copy.hideReplies
                : fill(copy.showReplies, {
                    n: replies.length - VISIBLE_REPLIES,
                  }),
            );
            toggle.type = 'button';
            toggle.setAttribute('aria-expanded', String(open));
            toggle.addEventListener('click', () => {
              if (s.expanded.has(thread.id)) s.expanded.delete(thread.id);
              else s.expanded.add(thread.id);
              s.load();
            });
            li.append(toggle);
          }
        }
        return li;
      }),
    );
    s.state.textContent = data.comments.length ? '' : copy.empty;
    renderPages(s, data);
  } catch {
    s.state.textContent = copy.loadFailed;
  }
}
