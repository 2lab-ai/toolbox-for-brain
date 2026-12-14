export const $ = sel => document.querySelector(sel);
export const t = (id, args) => chrome.i18n.getMessage(id, args);
document.documentElement.lang = chrome.i18n.getUILanguage();
for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
for (const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label', t(el.dataset.label));
export function element(tag, text, cls) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
export async function request(msg) {
  const result = await chrome.runtime.sendMessage(msg);
  if (!result || result.error) throw Error(result?.error || 'error');
  return result;
}
export function notice(id) {
  $('#message').textContent = id ? t(id) : '';
}
export function fail(e) {
  notice(['invalid', 'limit'].includes(e.message) ? e.message : 'error');
}
for (const button of document.querySelectorAll('[data-options]')) {
  button.onclick = () => chrome.runtime.openOptionsPage();
}
