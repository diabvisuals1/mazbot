import { getHelperBookings } from './helperDashboard.js';
import { recordedServiceValue } from './operations.js';
import { dateKey, parseDate, shiftDate, weekStart } from './schedule.js';

export const earningsPath = '/helper/earnings';
export const withdrawalPath = earningsPath + '/withdraw';
export const withdrawalReceiptPath = id => earningsPath + '/receipt/' + encodeURIComponent(id);
export const isWithdrawalPath = path => path === withdrawalPath || /^\/helper\/earnings\/receipt\/[^/]+$/.test(path);

const completedStates = new Set(['Completed', 'Reviewed']);
const pendingStates = new Set(['Agreement signed', 'Summary ready', 'Confirmed', 'Active', 'Trial', 'Issue reported', 'Completion pending']);
const formatter = new Intl.NumberFormat('en-EG', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });
const dayLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const monthLabel = new Intl.DateTimeFormat('en-GB', { month: 'short' });
const cents = value => Math.max(0, Math.round((Number(value) || 0) * 100));
export const earningsAmount = minor => formatter.format(minor / 100);
export const earningsMoney = minor => 'EGP ' + earningsAmount(minor);

export const withdrawalMethods = {
  wallet: { label: 'Vodafone Cash', detail: 'Mobile wallet', field: 'Wallet number', example: '01000000042' },
  bank: { label: 'Bank account', detail: 'Egyptian bank transfer', field: 'Egyptian IBAN', example: 'EG510000000000000000000000042' },
};

const localDay = (stamp, fallback) => Number.isFinite(Date.parse(stamp)) ? dateKey(new Date(stamp)) : fallback;
const sum = records => records.reduce((total, record) => total + record.amount, 0);

export function helperEarnings(bookings, helper, withdrawals, today = dateKey(new Date()), period = 'week') {
  const assigned = getHelperBookings(bookings, helper);
  const services = assigned.filter(booking => completedStates.has(booking.status)).map(booking => ({
    id: booking.id, day: localDay(booking.completedAt, booking.date), type: 'service', amount: cents(recordedServiceValue(booking)), booking,
  }));
  const paidOut = withdrawals.map(receipt => ({ ...receipt, day: localDay(receipt.createdAt), type: 'withdrawal' }));
  const start = period === 'week' ? weekStart(today) : period === 'month' ? shiftDate(today, -29) : '';
  const inPeriod = entry => !start || (entry.day >= start && entry.day <= today);
  const activity = [...services.filter(inPeriod), ...paidOut.filter(inPeriod)].sort((a, b) =>
    (b.createdAt || b.booking?.completedAt || b.day || '').localeCompare(a.createdAt || a.booking?.completedAt || a.day || ''));
  const pending = assigned.reduce((total, booking) => {
    if (pendingStates.has(booking.status) && !booking.refundAmount) return total + cents(booking.price);
    if (!completedStates.has(booking.status) || booking.refundAmount) return total;
    return total + Math.max(0, cents(booking.price) - cents(recordedServiceValue(booking)));
  }, 0);
  const earned = sum(services), withdrawn = sum(paidOut);
  return { available: Math.max(0, earned - withdrawn), pending, received: sum(services.filter(inPeriod)), earned,
    withdrawn, activity, chart: earningsChart(services, start, today, period) };
}

function earningsChart(services, start, today, period) {
  if (period === 'all') {
    const date = parseDate(today);
    const months = Array.from({ length: 5 }, (_, index) => new Date(date.getFullYear(), date.getMonth() + index - 4, 1));
    const first = dateKey(months[0]);
    return [{ key: 'earlier', label: 'Earlier', amount: sum(services.filter(item => item.day && item.day < first)) }, ...months.map(month => {
      const key = dateKey(month).slice(0, 7);
      return { key, label: monthLabel.format(month), amount: sum(services.filter(item => item.day?.startsWith(key))) };
    })];
  }
  const span = period === 'week' ? 1 : 5;
  return Array.from({ length: period === 'week' ? 7 : 6 }, (_, index) => {
    const first = shiftDate(start, index * span);
    const last = shiftDate(first, span - 1);
    return { key: first, label: (span === 1 ? weekday : dayLabel).format(parseDate(first)),
      amount: sum(services.filter(item => item.day >= first && item.day <= last && item.day <= today)) };
  });
}

const normalizeDigits = value => String(value || '').replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15));

function ibanRemainder(iban) {
  return [...(iban.slice(4) + '1416' + iban.slice(2, 4))].reduce((value, digit) => (value * 10 + Number(digit)) % 97, 0);
}

export function validateWithdrawal({ method, amount, destination }, available) {
  if (!Object.hasOwn(withdrawalMethods, method)) throw new Error('Choose a transfer method.');
  const value = normalizeDigits(amount).trim().replace('٫', '.');
  const minor = Math.round(Number(value) * 100);
  if (!/^\d+(?:\.\d{1,2})?$/.test(value) || !Number.isSafeInteger(minor) || minor <= 0) throw new Error('Enter an amount greater than zero, with up to two decimal places.');
  if (minor > available) throw new Error('That amount exceeds your available balance.');
  const target = normalizeDigits(destination).replace(/\s+/g, '').toUpperCase();
  if (method === 'wallet' && !/^(?:0|\+20)1[0125]\d{8}$/.test(target)) throw new Error('Enter an Egyptian mobile number for the wallet.');
  if (method === 'bank' && (!/^EG\d{27}$/.test(target) || ibanRemainder(target) !== 1)) throw new Error('Enter a valid 29-character Egyptian IBAN.');
  return { method, amount: minor, lastFour: target.slice(-4) };
}

export function recordDemoWithdrawal(records, draft, earned, id, now = new Date()) {
  const existing = records.find(record => record.id === id);
  if (existing) return existing;
  const data = validateWithdrawal(draft, Math.max(0, earned - sum(records)));
  return { id, ...data, createdAt: now.toISOString() };
}
