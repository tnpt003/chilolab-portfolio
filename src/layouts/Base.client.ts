// Browser script of Base.astro, bundled by Astro like the inline script it was.

import { watchDeploy } from './owner/deploy';
import { liveEditor } from './owner/live-editor';

const bar = document.querySelector<HTMLElement>('[data-owner-bar]');
if (bar && document.cookie.includes('__Host-chilolab_admin=1'))
  fetch('/api/me')
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      if (!data?.user?.owner) return;
      const pending = bar.querySelector<HTMLElement>('[data-owner-pending]')!;
      const { held = 0, feedback = 0 } = data.pending ?? {};
      if (held || feedback)
        pending.textContent = bar.dataset
          .pending!.replace('{held}', String(held))
          .replace('{feedback}', String(feedback));
      else pending.remove();
      bar.hidden = false;
      // Edit buttons: each [data-edit] block gets a link to its CMS
      // entry in its top-right corner. Visitors never get these.
      const label = bar.dataset.editLabel!;
      for (const block of document.querySelectorAll<HTMLElement>(
        '[data-edit]',
      )) {
        const link = document.createElement('a');
        link.className = 'edit-pin';
        link.href = block.dataset.edit!;
        link.textContent = `✎ ${label}`;
        const name = block.querySelector('h1, h2, h3')?.textContent;
        if (name) link.setAttribute('aria-label', `${label}: ${name}`);
        block.classList.add('has-edit');
        block.prepend(link);
      }
      watchDeploy(bar);
      liveEditor(bar);
    })
    .catch(() => {});
