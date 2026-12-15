// Editor layout: the form alone, full width like a page, and a "Xem trước"
// button next to Save that swaps it for a full-width preview. Sveltia has no
// API for toolbar buttons; if its markup changes, the button simply does not
// appear and the CMS keeps its own side-by-side preview.
import { text } from './common.js';

const style = document.createElement('style');
style.textContent = `
  .content-editor .content-area > .resizable-pane-group > .resizable-pane:first-of-type {
    flex: 1 1 100% !important;
  }
  .content-editor .content-area > .resizable-pane-group > :not(.resizable-pane),
  .content-editor .content-area > .resizable-pane-group > .resizable-pane:not(:first-of-type) {
    display: none !important;
  }
  html.cms-preview .content-editor .content-area > .resizable-pane-group > .resizable-pane:first-of-type {
    display: none !important;
  }
  html.cms-preview .content-editor .content-area > .resizable-pane-group > .resizable-pane:last-of-type {
    display: block !important;
    flex: 1 1 100% !important;
  }
  .content-editor .content-area > .resizable-pane-group > .resizable-pane:first-of-type > * {
    max-width: 920px;
    margin-inline: auto;
  }
  .content-editor .content-area > .swap-button { display: none !important; }
  .chilolab-preview-button { margin-inline-end: 8px; }
`;
document.head.append(style);

function setPreview(on) {
  document.documentElement.classList.toggle('cms-preview', on);
  for (const button of document.querySelectorAll('.chilolab-preview-button'))
    button.querySelector('.label-text').textContent = on
      ? text.back
      : text.preview;
}

function addButton() {
  const editor = document.querySelector('.content-editor');
  if (!editor) {
    // Left the editor: the next entry opens on the form.
    if (document.documentElement.classList.contains('cms-preview'))
      setPreview(false);
    return;
  }
  if (editor.querySelector('.chilolab-preview-button')) return;
  const panes = editor.querySelectorAll(
    '.content-area > .resizable-pane-group > .resizable-pane',
  );
  const save = [...editor.querySelectorAll('[role="toolbar"] button')].find(
    (button) =>
      button.dataset.label === 'Save' || button.textContent.trim() === 'Save',
  );
  // No preview pane (turned off in the ⋮ menu) or no Save button: keep
  // Sveltia's own layout instead of hiding anything.
  if (!save || panes.length < 2) {
    style.disabled = true;
    return;
  }
  style.disabled = false;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = [...save.classList]
    .filter((name) => name !== 'primary')
    .concat('secondary', 'chilolab-preview-button')
    .join(' ');
  const label = document.createElement('span');
  label.className = 'label-text';
  button.append(label);
  button.addEventListener('click', () =>
    setPreview(!document.documentElement.classList.contains('cms-preview')),
  );
  save.before(button);
  setPreview(false);
}

new MutationObserver(addButton).observe(document.body, {
  childList: true,
  subtree: true,
});
