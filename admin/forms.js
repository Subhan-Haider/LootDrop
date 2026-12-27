const pending = new Map();

document.addEventListener('submit', event => {
  if (event.defaultPrevented) return;
  const form = event.target;
  if (pending.has(form)) {
    event.preventDefault();
    return;
  }
  if (form.dataset.confirm && !window.confirm(form.dataset.confirm)) {
    event.preventDefault();
    return;
  }
  const button = event.submitter;
  if (!button) return;
  pending.set(form, { button, label: button.textContent });
  form.setAttribute('aria-busy', 'true');
  button.textContent = 'Please wait…';
  button.disabled = true;
});

window.addEventListener('pageshow', () => {
  for (const [form, { button, label }] of pending) {
    form.removeAttribute('aria-busy');
    button.textContent = label;
    button.disabled = false;
  }
  pending.clear();
});
