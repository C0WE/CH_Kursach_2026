// Only templates created here are inserted as HTML. API data is always escaped.
class Markup {
  constructor(value) { this.value = value; }
}
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function interpolate(value) {
  if (value instanceof Markup) return value.value;
  if (Array.isArray(value)) return value.map(interpolate).join('');
  return escapeHtml(value);
}
export function html(strings, ...values) {
  return new Markup(strings.reduce((result, part, i) => result + part + (i < values.length ? interpolate(values[i]) : ''), ''));
}
export function render(container, template) {
  if (!(template instanceof Markup)) throw new TypeError('Expected an HTML template');
  container.innerHTML = template.value;
}
export function showError(container, error = '') {
  container.hidden = !error;
  container.textContent = error;
}
export function bind(context, target, event, listener) {
  target.addEventListener(event, listener, { signal: context.signal });
}
export async function submitAction(context, button, action, errorBox) {
  if (button.disabled) return;
  button.disabled = true;
  const original = [...button.childNodes];
  button.textContent = 'Подождите…';
  showError(errorBox);
  try { await action(); }
  catch (error) { if (!context.signal.aborted) showError(errorBox, error.message); }
  finally {
    if (!context.signal.aborted) { button.replaceChildren(...original); button.disabled = false; }
  }
}
