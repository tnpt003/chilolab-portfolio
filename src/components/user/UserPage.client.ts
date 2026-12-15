// Browser script of UserPage.astro: the shared start, then one part per page
// in ./scripts/ (login and its email code, account, unsubscribe).
import { account } from './scripts/account';
import { login } from './scripts/login';
import type { Copy } from './scripts/types';
import { unsubscribe } from './scripts/unsubscribe';

const root = document.querySelector<HTMLElement>('[data-user-page]');
if (root) {
  const copy = JSON.parse(root.dataset.copy ?? '{}') as Copy;
  const locale = root.dataset.locale!;
  const params = new URLSearchParams(location.search);
  const back = params.get('return');
  const safeBack =
    back && back.startsWith('/') && !back.startsWith('//') ? back : null;
  const me = fetch('/api/me')
    .then((response) => (response.ok ? response.json() : { user: null }))
    .catch(() => ({ user: null, providers: {} }));
  const page = { root, copy, locale, safeBack, me };

  if (root.dataset.userPage === 'unsubscribe') unsubscribe(page);
  else if (root.dataset.userPage === 'login') login(page, params);
  else account(page);
}
