// Owner bar: on-page editing of text and pictures (worker/editing/live.ts).

import { watchDeploy } from './deploy';

// On-page editing (worker/editing/live.ts). "Edit on page" makes every
// [data-cms] text editable in place (Enter saves, Esc cancels) and puts
// a "replace" button on every img[data-cms-image]. Each save shows to
// visitors at once; "Publish" writes them all to the repository in one
// commit, which the deploy status then follows.
export function liveEditor(bar: HTMLElement) {
  const text = JSON.parse(bar.dataset.live!) as Record<string, string>;
  const pick = <T extends HTMLElement>(name: string) =>
    bar.querySelector<T>(`[data-live-${name}]`)!;
  const toggle = pick<HTMLButtonElement>('toggle');
  const status = pick('status');
  const publish = pick<HTMLButtonElement>('publish');
  const discard = pick<HTMLButtonElement>('discard');
  const fields = [...document.querySelectorAll<HTMLElement>('[data-cms]')];
  const images = [
    ...document.querySelectorAll<HTMLImageElement>('img[data-cms-image]'),
  ];
  let pending = 0;
  let on = false;
  const before = new WeakMap<HTMLElement, string>();
  const say = (message: string) => (status.textContent = message);
  const plain = (el: HTMLElement) =>
    (el.textContent ?? '').replace(/\s+/g, ' ').trim();
  const show = (count: number) => {
    pending = count;
    publish.hidden = discard.hidden = count === 0;
    publish.textContent = count ? `${text.publish} (${count})` : text.publish;
  };
  const send = (path: string, body: BodyInit) =>
    fetch(path, {
      method: 'POST',
      headers:
        typeof body === 'string'
          ? { 'Content-Type': 'application/json' }
          : undefined,
      body,
    }).then(async (response) => {
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? response.status);
      return data;
    });

  fetch('/api/live')
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      if (!data) return;
      show(data.pending);
      if (data.pending) say(text.pending.replace('{n}', String(data.pending)));
    })
    .catch(() => {});
  if (!fields.length && !images.length) return;
  toggle.hidden = false;

  function save(el: HTMLElement) {
    const value = plain(el);
    const old = before.get(el) ?? value;
    if (!value) el.textContent = old;
    if (!value || value === old) return;
    el.classList.add('live-saving');
    send('/api/live', JSON.stringify({ key: el.dataset.cms, value }))
      .then((data) => {
        // The same field may show twice (a project title in the
        // footer and on its row).
        for (const other of fields)
          if (other.dataset.cms === el.dataset.cms) {
            if (other !== el) other.textContent = value;
            before.set(other, value);
          }
        say(text.saved);
        show(data.pending);
      })
      .catch(() => {
        el.classList.add('live-failed');
        say(text.failed);
      })
      .finally(() => el.classList.remove('live-saving'));
  }
  for (const el of fields) {
    el.addEventListener('focus', () => {
      if (!on) return;
      before.set(el, plain(el));
      el.classList.remove('live-failed');
    });
    el.addEventListener('blur', () => on && save(el));
    el.addEventListener('keydown', (event) => {
      if (!on) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        el.blur();
      } else if (event.key === 'Escape') {
        el.textContent = before.get(el) ?? el.textContent;
        el.blur();
      }
    });
  }
  // Text inside a link is edited, not followed.
  document.addEventListener(
    'click',
    (event) => {
      if (on && (event.target as Element).closest?.('[data-cms]'))
        event.preventDefault();
    },
    true,
  );

  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = 'image/png,image/jpeg,image/webp';
  picker.hidden = true;
  document.body.append(picker);
  let target: HTMLImageElement | null = null;
  const buttons = images.map((img) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'live-image-button';
    button.textContent = text.image;
    if (img.alt) button.setAttribute('aria-label', `${text.image}: ${img.alt}`);
    button.hidden = true;
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      target = img;
      picker.value = '';
      picker.click();
    });
    img.parentElement!.classList.add('live-image-host');
    img.parentElement!.append(button);
    return button;
  });
  picker.addEventListener('change', () => {
    const file = picker.files?.[0];
    const img = target;
    if (!file || !img) return;
    if (file.size > 8 * 1024 * 1024) return say(text.imageTooLarge);
    const form = new FormData();
    form.set('key', img.dataset.cmsImage!);
    form.set('file', file);
    say(text.uploading);
    send('/api/live/image', form)
      .then((data) => {
        for (const other of images)
          if (other.dataset.cmsImage === img.dataset.cmsImage) {
            other.removeAttribute('srcset');
            other.removeAttribute('sizes');
            other.removeAttribute('height');
            other.src = data.url;
          }
        say(text.saved);
        show(data.pending);
      })
      .catch((error: Error) =>
        say(
          error.message === 'file_type'
            ? text.imageType
            : error.message === 'file_too_large'
              ? text.imageTooLarge
              : text.failed,
        ),
      );
  });

  toggle.addEventListener('click', () => {
    on = !on;
    toggle.setAttribute('aria-pressed', String(on));
    toggle.textContent = on ? text.stop : text.edit;
    document.documentElement.classList.toggle('live-editing', on);
    for (const el of fields)
      if (on) {
        el.setAttribute('contenteditable', 'plaintext-only');
        // Browsers without plaintext-only: plain contenteditable;
        // only the text is ever read back.
        if (!el.isContentEditable) el.contentEditable = 'true';
      } else el.removeAttribute('contenteditable');
    for (const button of buttons) button.hidden = !on;
    say(on ? text.hint : '');
  });
  publish.addEventListener('click', () => {
    publish.disabled = true;
    say(text.publishing);
    send('/api/live/publish', '{}')
      .then((data) => {
        show(data.pending);
        say(text.published);
        watchDeploy(bar);
      })
      .catch((error: Error) =>
        say(text.publishFailed.replace('{error}', error.message)),
      )
      .finally(() => (publish.disabled = false));
  });
  discard.addEventListener('click', () => {
    if (!confirm(text.discardConfirm.replace('{n}', String(pending)))) return;
    send('/api/live/discard', '{}')
      .then(() => location.reload())
      .catch(() => say(text.failed));
  });
}
