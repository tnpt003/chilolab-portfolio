// /user/account: the member's name, new version emails, sign out and delete.
import type { UserPage } from './types';

export function account(page: UserPage) {
  const { root, copy, locale, me } = page;
  const body = root.querySelector<HTMLElement>('[data-account-body]')!;
  const form = root.querySelector<HTMLFormElement>('[data-name-form]')!;
  const input = form.querySelector<HTMLInputElement>('input')!;
  const status = form.querySelector<HTMLElement>('[data-status]')!;
  me.then((data) => {
    if (!data.user)
      return location.replace(
        `${root.dataset.login}?${new URLSearchParams({ return: location.pathname + location.hash })}`,
      );
    root.querySelector('[data-email]')!.textContent = data.user.email;
    input.value = data.user.displayName;
    if (data.user.owner)
      root.querySelector<HTMLElement>('[data-admin]')!.hidden = false;
    body.hidden = false;
    setupUpdates();
  });

  // New version emails: one checkbox per project, saved on change.
  async function setupUpdates() {
    const list = root!.querySelector<HTMLFieldSetElement>('[data-updates]')!;
    const status = root!.querySelector<HTMLElement>('[data-updates-status]')!;
    const response = await fetch('/api/subscriptions').catch(() => null);
    if (!response?.ok) {
      status.textContent = copy.updates.failed;
      return;
    }
    const { projects } = (await response.json()) as { projects: string[] };
    for (const box of list.querySelectorAll<HTMLInputElement>('input'))
      box.checked = projects.includes(box.value);
    list.disabled = false;
    list.addEventListener('change', async (event) => {
      const box = event.target as HTMLInputElement;
      box.disabled = true;
      const saved = await fetch('/api/subscriptions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project: box.value,
          subscribed: box.checked,
          locale,
        }),
      }).catch(() => null);
      if (!saved?.ok) box.checked = !box.checked;
      status.textContent = saved?.ok ? copy.updates.saved : copy.updates.failed;
      box.disabled = false;
    });
    if (location.hash === '#updates')
      root!.querySelector('#updates')?.scrollIntoView();
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.checkValidity()) return form.reportValidity();
    const response = await fetch('/api/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: input.value }),
    }).catch(() => null);
    status.textContent = response?.ok ? copy.saved : copy.failed;
  });
  root.querySelector('[data-sign-out]')!.addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    location.replace(root.dataset.home!);
  });
  root.querySelector('[data-delete]')!.addEventListener('click', async () => {
    if (!confirm(copy.deleteConfirm)) return;
    const result = root.querySelector<HTMLElement>('[data-delete-status]')!;
    const response = await fetch('/api/me', { method: 'DELETE' }).catch(
      () => null,
    );
    if (!response?.ok) {
      result.textContent = copy.failed;
      return;
    }
    result.textContent = copy.deleted;
    setTimeout(() => location.replace(root.dataset.home!), 1500);
  });
}
