// /user/unsubscribe: stop new version emails with the token from the email link.
import type { UserPage } from './types';

export function unsubscribe(page: UserPage) {
  const { root, copy, locale } = page;
  const button = root.querySelector<HTMLButtonElement>(
    '[data-unsubscribe-button]',
  )!;
  const status = root.querySelector<HTMLElement>('[data-unsubscribe-status]')!;
  // From the email link /user/unsubscribe#<token>; the part after # is
  // never sent to the server or to page analytics.
  const token = decodeURIComponent(location.hash.slice(1));
  if (!token) {
    button.hidden = true;
    status.textContent = copy.updates.unsubscribeInvalid;
  }
  button.addEventListener('click', async () => {
    button.disabled = true;
    const response = await fetch('/api/subscriptions/unsubscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, locale }),
    }).catch(() => null);
    const data = response ? await response.json().catch(() => ({})) : {};
    if (response?.ok) {
      button.hidden = true;
      status.textContent = copy.updates.unsubscribed.replace(
        '{project}',
        data.title ?? '',
      );
    } else if (response?.status === 404 || response?.status === 400) {
      button.hidden = true;
      status.textContent = copy.updates.unsubscribeInvalid;
    } else {
      button.disabled = false;
      status.textContent = copy.updates.failed;
    }
  });
}
