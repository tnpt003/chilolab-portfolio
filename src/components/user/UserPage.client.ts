// Browser script of UserPage.astro, bundled by Astro like the inline script it was.

const root = document.querySelector<HTMLElement>('[data-user-page]');
if (root) {
  type Copy = { [key: string]: string } & {
    errors: Record<string, string>;
    emailErrors: Record<string, string>;
    updates: Record<string, string>;
  };
  const copy = JSON.parse(root.dataset.copy ?? '{}') as Copy;
  const locale = root.dataset.locale!;
  const params = new URLSearchParams(location.search);
  const back = params.get('return');
  const safeBack =
    back && back.startsWith('/') && !back.startsWith('//') ? back : null;
  const me = fetch('/api/me')
    .then((response) => (response.ok ? response.json() : { user: null }))
    .catch(() => ({ user: null, providers: {} }));

  if (root.dataset.userPage === 'unsubscribe') {
    const button = root.querySelector<HTMLButtonElement>(
      '[data-unsubscribe-button]',
    )!;
    const status = root.querySelector<HTMLElement>(
      '[data-unsubscribe-status]',
    )!;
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
  } else if (root.dataset.userPage === 'login') {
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
      if (data.providers?.email) setupEmail();
    });

    // Email + 6-digit code. Turnstile loads only once the email field is used.
    function setupEmail() {
      type Turnstile = {
        render: (
          el: HTMLElement,
          options: Record<string, unknown>,
        ) => string | undefined;
        reset: (id?: string) => void;
      };
      const block = root!.querySelector<HTMLElement>('[data-email-block]')!;
      const emailForm =
        block.querySelector<HTMLFormElement>('[data-email-form]')!;
      const codeForm =
        block.querySelector<HTMLFormElement>('[data-code-form]')!;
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
  } else {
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
        status.textContent = saved?.ok
          ? copy.updates.saved
          : copy.updates.failed;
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
    root
      .querySelector('[data-sign-out]')!
      .addEventListener('click', async () => {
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
}

// A module, like the <script> it came from: its names stay local.
export {};
