export const LANGUAGE_KEY = 'rk-portfolio-language';
export function resolveLanguage(saved, countryDefault) {
  if (saved === 'cs' || saved === 'en') return saved;
  return countryDefault === 'cs' ? 'cs' : 'en';
}
export function initialLanguage() {
  let saved;
  try { saved = localStorage.getItem(LANGUAGE_KEY); } catch { /* Storage may be disabled. */ }
  return resolveLanguage(saved, document.documentElement.lang);
}
export function saveLanguage(language) {
  try { localStorage.setItem(LANGUAGE_KEY, language); } catch { /* Switching still works for this visit. */ }
}
