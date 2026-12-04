export const languages = [
  { code: 'en', locale: 'en-GB', name: 'English', dir: 'ltr', title: 'Language', closeLabel: 'Close language picker' },
  { code: 'ar', locale: 'ar-EG', name: 'العربية', dir: 'rtl', title: 'اللغة', closeLabel: 'إغلاق اختيار اللغة' },
];

const storageKey = 'mazbot:language';
const listeners = new Set();
let activeLanguage = languages[0];
const findLanguage = code => languages.find(language => language.code === code);

export function getLanguage() {
  return activeLanguage;
}

export function subscribeLanguage(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setLanguage(code) {
  const language = findLanguage(code);
  if (!language) return;
  activeLanguage = language;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = language.code;
    document.documentElement.dir = language.dir;
  }
  try { localStorage.setItem(storageKey, language.code); } catch {}
  listeners.forEach(listener => listener());
}

export function initializeLanguage() {
  let stored;
  try { stored = findLanguage(localStorage.getItem(storageKey)); } catch {}
  setLanguage((stored ?? languages[0]).code);
}

export function displayLocale(englishLocale = 'en-GB') {
  return activeLanguage.code === 'en' ? englishLocale : activeLanguage.locale;
}

function localizedFormatter(Formatter, englishLocale, options) {
  const cache = new Map();
  return {
    format(value) {
      const locale = displayLocale(englishLocale);
      if (!cache.has(locale)) cache.set(locale, new Formatter(locale, options));
      return cache.get(locale).format(value);
    },
  };
}

export const dateFormatter = (englishLocale, options) => localizedFormatter(Intl.DateTimeFormat, englishLocale, options);
export const numberFormatter = (englishLocale, options) => localizedFormatter(Intl.NumberFormat, englishLocale, options);
