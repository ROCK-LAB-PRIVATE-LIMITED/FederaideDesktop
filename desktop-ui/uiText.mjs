import catalog from './assets/ui_text_mobile.csv.mjs';

const locale = Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase().split('-')[0];
const deviceLanguage = Object.hasOwn(catalog, locale) ? locale : 'en';
export let uiLanguage = deviceLanguage;

export function setUILanguage(language) {
  const next = Object.hasOwn(catalog, language) ? language : deviceLanguage;
  if (uiLanguage === next) return false;
  uiLanguage = next;
  return true;
}

export function uiText(id, values = {}) {
  if (!Object.hasOwn(catalog.en, id)) throw new Error(`Missing UI text ID: ${id}`);
  return (catalog[uiLanguage][id] || catalog.en[id]).replace(/\{(\w+)\}/g, (placeholder, key) => (
    Object.hasOwn(values, key) ? String(values[key]) : placeholder
  ));
}

export function htmlText(id, values) {
  const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return uiText(id, values).replace(/[&<>"']/g, character => escapes[character]);
}

export function scriptText(id) {
  return JSON.stringify(uiText(id)).replace(/</g, '\\u003c');
}

export function scriptTextMap(prefix) {
  const entries = Object.keys(catalog.en).filter(key => key.startsWith(prefix))
    .map(key => [key.slice(prefix.length), uiText(key)]);
  return JSON.stringify(Object.fromEntries(entries)).replace(/</g, '\\u003c');
}
