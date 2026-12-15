// Sign-in with an email and a 6-digit code. Turnstile loads only once the
// email field is used.
import type { UserPage } from './types';

export function setupEmail(page: UserPage) {
  const { root, copy, locale, safeBack } = page;
  type Turnstile = {
    render: (
      el: HTMLElement,
      options: Record<string, unknown>,
    ) => string | undefined;
    reset: (id?: string) => void;
  };
  const block = root!.querySelector<HTMLElement>('[data-email-block]')!;
  const emailForm = block.querySelector<HTMLFormElement>('[data-email-form]')!;
  const codeForm = block.querySelector<HTMLFormElement>('[data-code-form]')!;
  const status = block.querySelector<HTMLElement>('[data-email-status]')!;
  const emailInput = emailForm.querySelector<HTMLInputElement>('input')!;
  const codeInput = codeForm.querySelector<HTMLInputElement>('input')!;
  const slot = emailForm.querySelector<HTMLElement>('[data-turnstile]')!;
  const errors = copy.emailErrors;
  let token = '';
  let widget: string | undefined;
  let api: Turnstile | undefined;
  let loader: Promise<Turnstile> | undefined;
  const loadTurnstile = () =>
    (loader ??= new Promise<Turnstile>((resolve, reject) => {
      const script = document.createElement('script');
      script.src =
        'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.onload = () => {
        const value = (window as unknown as { turnstile?: Turnstile })
          .turnstile;
        if (value) resolve(value);
        else reject(new Error('Turnstile unavailable'));
      };
      script.onerror = () => reject(new Error('Turnstile failed'));
      document.head.append(script);
    }));
  const start = () =>
    loadTurnstile()
      .then((turnstile) => {
        api = turnstile;
        if (widget !== undefined) return;
        widget = turnstile.render(slot, {
          sitekey: root!.dataset.sitekey,
          language: locale,
          callback: (value: string) => (token = value),
          'expired-callback': () => (token = ''),
          'error-callback': () => (token = ''),
        });
      })
      .catch(() => (status.textContent = errors.verification_failed));
  const post = async (path: string, body: Record<string, unknown>) => {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error ?? 'failed');
    return data;
  };
  const showEmailStep = (clear: boolean) => {
    codeForm.hidden = true;
    emailForm.hidden = false;
    if (clear) emailInput.value = '';
    token = '';
    api?.reset(widget);
    emailInput.focus();
  };

  emailForm.addEventListener('focusin', start, { once: true });
  emailForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!emailForm.checkValidity()) return emailForm.reportValidity();
    if (!token) {
      start();
      status.textContent = copy.verifying;
      return;
    }
    const button = emailForm.querySelector('button')!;
    button.disabled = true;
    status.textContent = copy.sending;
    try {
      await post('/api/auth/email/start', {
        email: emailInput.value,
        locale,
        token,
      });
      status.textContent = '';
      codeForm.querySelector('[data-code-sent]')!.textContent =
        copy.codeSent.replace('{email}', emailInput.value.trim());
      emailForm.hidden = true;
      codeForm.hidden = false;
      codeInput.value = '';
      codeInput.focus();
    } catch (error) {
      status.textContent =
        errors[(error as Error).message] ?? errors.mail_failed;
      token = '';
      api?.reset(widget);
    } finally {
      button.disabled = false;
    }
  });
  codeForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!codeForm.checkValidity()) return codeForm.reportValidity();
    const button = codeForm.querySelector<HTMLButtonElement>(
      'button[type=submit]',
    )!;
    button.disabled = true;
    try {
      const data = await post('/api/auth/email/verify', {
        email: emailInput.value,
        code: codeInput.value,
        return: safeBack ?? root!.dataset.account,
      });
      location.replace(data.return);
    } catch (error) {
      status.textContent =
        errors[(error as Error).message] ?? errors.invalid_code;
      button.disabled = false;
    }
  });
  codeForm
    .querySelector('[data-resend]')!
    .addEventListener('click', () => showEmailStep(false));
  codeForm
    .querySelector('[data-change]')!
    .addEventListener('click', () => showEmailStep(true));
  block.hidden = false;
}
