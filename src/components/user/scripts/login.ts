// /user/login: Google sign-in, errors from its callback, and the email code
// (./email-code.ts) when the Worker offers it.
import { setupEmail } from './email-code';
import type { UserPage } from './types';

export function login(page: UserPage, params: URLSearchParams) {
  const { root, copy, locale, safeBack, me } = page;
  const error = root.querySelector<HTMLElement>('[data-error]')!;
  const google = root.querySelector<HTMLAnchorElement>('[data-google]')!;
  const code = params.get('error');
  if (code) error.textContent = copy.errors[code] ?? copy.errors.google;
  google.href = `/api/auth/google?${new URLSearchParams({
    locale,
    return: safeBack ?? root.dataset.account!,
  })}`;
  me.then((data) => {
    if (data.user) location.replace(safeBack ?? root.dataset.account!);
    else if (data.providers && !data.providers.google) {
      error.textContent = copy.unavailable;
      google.setAttribute('aria-disabled', 'true');
      google.removeAttribute('href');
    }
    if (data.providers?.email) setupEmail(page);
  });
}
