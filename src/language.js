export const LANGUAGE_KEY = 'rk-portfolio-language';
export function resolveLanguage(saved, browserLanguage) {
  if (saved === 'cs' || saved === 'en') return saved;
  if (typeof browserLanguage !== 'string' || !browserLanguage.trim()) return 'cs';
  const primary = browserLanguage.trim().toLowerCase().split(/[-_]/)[0];
  return ['cs', 'sk'].includes(primary) ? 'cs' : 'en';
}
export function initialLanguage() {
  let saved;
  try { saved = localStorage.getItem(LANGUAGE_KEY); } catch { /* Storage may be disabled. */ }
  const browser = typeof navigator === 'undefined' ? undefined : navigator;
  return resolveLanguage(saved, browser?.languages?.[0] || browser?.language);
}
export function saveLanguage(language) {
  try { localStorage.setItem(LANGUAGE_KEY, language); } catch { /* Switching still works for this visit. */ }
}
