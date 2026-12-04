import { dateFormatter, getLanguage, numberFormatter } from './language.js';
import { arabicMessages } from './messages.ar.js';

const normalize = value => value.replace(/&amp;/g, '&').replace(/[’‘]/g, "'").trim().replace(/\s+/g, ' ').toLowerCase();
const arabic = new Map(arabicMessages.trim().split('\n').map(line => {
  const separator = line.lastIndexOf('|');
  const source = line.slice(0, separator).trim();
  const translation = line.slice(separator + 1).trim();
  return [normalize(source), translation];
}));

export const arabicDigits = value => String(value).replace(/[0-9]/g, digit => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]);
export const asciiDigits = value => String(value).replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15));

export function localDigits(value) {
  return getLanguage().code === 'ar' ? arabicDigits(value) : value;
}

export function inlineDirection() {
  return getLanguage().dir === 'rtl' ? -1 : 1;
}

const hourFormat = numberFormatter('en-GB', { style: 'unit', unit: 'hour', unitDisplay: 'long' });
const minuteFormat = numberFormatter('en-GB', { style: 'unit', unit: 'minute', unitDisplay: 'long' });
const compactDate = dateFormatter('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const formatHours = value => hourFormat.format(value);
export const formatMinutes = value => minuteFormat.format(value);

export function t(value) {
  if (getLanguage().code !== 'ar') return value;
  if (typeof value === 'number') return arabicDigits(value);
  if (typeof value !== 'string' || !value.trim()) return value;
  const key = normalize(value);
  const direct = arabic.get(key);
  if (direct) return value.replace(value.trim(), direct);

  const price = value.trim().match(/^EGP\s+([\d,.]+)(?:\s*\/\s*(day|hour))?$/i);
  if (price) return arabicDigits(price[1]).replaceAll(',', '٬').replaceAll('.', '٫') + ' ج.م.' + (price[2] ? ' ' + t('per ' + price[2]) : '');

  const score = key.match(/^(\d+(?:\.\d+)?) out of (\d+)$/);
  if (score) return arabicDigits(score[1]) + ' من ' + arabicDigits(score[2]);

  const step = key.match(/^step (\d+) of (\d+)$/);
  if (step) return 'الخطوة ' + arabicDigits(step[1]) + ' من ' + arabicDigits(step[2]);

  if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
    const date = new Date(key + 'T12:00:00');
    if (!Number.isNaN(date.getTime())) return compactDate.format(date);
  }

  const shortDate = value.trim().match(/^(\d{1,2}) ([a-z]{3})(?: (\d{4}))?$/i);
  if (shortDate && arabic.has(normalize(shortDate[2]))) return arabicDigits(shortDate[1]) + ' ' + t(shortDate[2]) + (shortDate[3] ? ' ' + arabicDigits(shortDate[3]) : '');

  const ending = key.match(/\s*[:.!؟→↗…·]+$/);
  const base = ending && arabic.get(key.slice(0, ending.index));
  if (base) return base + ending[0].replaceAll('→', '←').replaceAll('↗', '↖');
  if (/ · | • | \| |, /.test(value)) {
    const parts = value.split(/( · | • | \| |, )/);
    const translated = parts.map((part, index) => index % 2 ? part : t(part));
    if (translated.some((part, index) => part !== parts[index])) {
      return translated.map((part, index) => index % 2 && part === ', ' ? '، ' : part).join('');
    }
  }

  const filtered = value.trim().match(/^(.+) \((\d+)\)$/);
  if (filtered && arabic.has(normalize(filtered[1]))) return t(filtered[1]) + ' (' + arabicDigits(filtered[2]) + ')';

  const numericText = value.trim().match(/^(\d+(?:\.\d+)?)\s+([a-z][a-z -]*)([.!?]?)$/i);
  if (numericText && arabic.has(normalize(numericText[2]))) return value.replace(value.trim(), arabicDigits(numericText[1]) + ' ' + t(numericText[2]) + numericText[3]);

  if (/^\d{1,2}:\d{2}(?:\s*[AP]M)?(?:\s*[–—-]\s*\d{1,2}:\d{2}(?:\s*[AP]M)?)?$/i.test(value.trim())) {
    return arabicDigits(value).replace(/\bAM\b/gi, 'ص').replace(/\bPM\b/gi, 'م');
  }

  const count = value.trim().match(/^(\d+)\s+(\w+)(.*)$/);
  if (count && arabic.has(count[2].toLowerCase())) return arabicDigits(count[1]) + ' ' + t(count[2]) + t(count[3]);
  return value;
}

function searchText(value) {
  return normalize(value).replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي');
}

export function matchesLocalized(query, ...values) {
  const phrase = searchText(query);
  if (!phrase) return true;
  const labels = values.filter(value => typeof value === 'string');
  return searchText(labels.join(' ')).includes(phrase) || searchText(labels.map(t).join(' ')).includes(phrase);
}
