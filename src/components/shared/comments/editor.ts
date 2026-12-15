// The box to write or edit a comment, and the message shown when a send fails.
import { el } from './dom';
import type { Section } from './types';

export const errorText = (s: Section, error: unknown) =>
  String(error).includes(':too_long')
    ? s.copy.tooLong.replace('{n}', String(s.maxLength))
    : String(error).includes(':hourly_limit')
      ? s.copy.hourlyLimit
      : String(error).includes('429')
        ? s.copy.rateLimited
        : String(error).includes('403')
          ? s.copy.closed
          : s.copy.failed;

export function editor(
  s: Section,
  initial: string,
  placeholder: string,
  submitLabel: string,
  onSubmit: (body: string) => Promise<string | void>,
  onCancel?: () => void,
) {
  const { copy } = s;
  const form = el('form', 'comment-form');
  const label = el('label', 'sr-only', placeholder);
  const area = el('textarea');
  const id = `comment-input-${Math.random().toString(36).slice(2)}`;
  label.htmlFor = id;
  area.id = id;
  area.required = true;
  area.maxLength = s.maxLength;
  area.rows = 3;
  area.placeholder = placeholder;
  area.value = initial;
  const row = el('div', 'comment-form-actions');
  const status = el('p', 'form-status');
  status.setAttribute('role', 'status');
  const submit = el('button', 'button', submitLabel);
  submit.type = 'submit';
  row.append(submit);
  if (onCancel) {
    const cancel = el('button', 'text-button', copy.cancel);
    cancel.type = 'button';
    cancel.addEventListener('click', onCancel);
    row.append(cancel);
  }
  form.append(label, area, row, status);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!area.value.trim()) return area.focus();
    submit.disabled = true;
    status.textContent = copy.sending;
    try {
      const message = await onSubmit(area.value);
      status.textContent = message ?? '';
    } catch (error) {
      status.textContent = errorText(s, error);
    } finally {
      submit.disabled = false;
    }
  });
  return { form, area, status };
}
