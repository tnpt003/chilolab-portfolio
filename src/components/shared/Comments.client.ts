// Browser script of Comments.astro: sets up each comment section on the page.
// The parts live in ./comments/: list (loading and paging), item (one comment
// and its buttons), composer (the new-comment box), editor (the text box).
import { renderComposer } from './comments/composer';
import { api } from './comments/dom';
import { load } from './comments/list';
import type { Copy, Section } from './comments/types';

function setup(root: HTMLElement) {
  const locale = root.dataset.locale!;
  const s: Section = {
    root,
    copy: JSON.parse(root.dataset.copy ?? '{}') as Copy,
    project: root.dataset.project!,
    version: root.dataset.version || null,
    locale,
    list: root.querySelector<HTMLOListElement>('[data-list]')!,
    state: root.querySelector<HTMLElement>('[data-state]')!,
    count: root.querySelector<HTMLElement>('[data-count]')!,
    pages: root.querySelector<HTMLElement>('[data-pages]')!,
    composer: root.querySelector<HTMLElement>('[data-composer]')!,
    heading: root.querySelector<HTMLElement>('#comments-heading')!,
    dateFormat: new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'vi-VN', {
      dateStyle: 'medium',
    }),
    page: 1,
    me: null,
    moderator: false,
    open: true,
    maxLength: 2000,
    expanded: new Set<number>(),
    load: () => load(s),
  };

  api('/api/me')
    .then((data) => (s.me = data.user))
    .catch(() => (s.me = null))
    .finally(() => {
      renderComposer(s);
      s.load();
    });
}

document.querySelectorAll<HTMLElement>('[data-comments]').forEach(setup);
