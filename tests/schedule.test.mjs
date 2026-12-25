import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bookingTime, buildScheduleDay, countScheduleBookings, dayBounds, helperWorkHours,
  parseDate, scheduleGroup, scheduleHistory, scheduleMonthDays, scheduleMonthStart, scheduleStatus, scheduleView, shiftDate, weekStart,
} from '../src/data/schedule.js';
import { getOwnerBookings, updateOwnerProfile } from '../src/data/ownerBookings.js';
import { getHelperBookings, getServiceEarnings } from '../src/data/helperDashboard.js';
import { transitionBooking } from '../src/data/bookingState.js';

const day = '2099-01-05';
const on = time => new Date(day + 'T' + time);
const earlier = new Date('2099-01-01T09:00:00');
const b = (id, time, hours, extra = {}) => ({ id, date: day, time, hours, status: 'Confirmed', ...extra });
const entries = model => model.rows.filter(row => row.type === 'booking');
const gaps = model => model.rows.filter(row => row.type === 'gap');

test('week and date queries survive short months, year boundaries and invalid dates', () => {
  assert.equal(weekStart('2027-01-01'), '2026-12-28');
  assert.equal(shiftDate('2026-12-28', 7), '2027-01-04');
  assert.equal(shiftDate('2028-02-28', 1), '2028-02-29');
  assert.equal(shiftDate('2027-02-28', 1), '2027-03-01');
  assert.equal(parseDate('2026-02-30'), null);
  assert.deepEqual(scheduleView('?date=2099-01-05&tab=Completed', '2099-01-01'),
    { date: day, segment: 'requests', filter: 'Completed' });
  assert.deepEqual(scheduleView('?tab=Requests', day), { date: day, segment: 'requests', filter: 'Requests' });
  assert.equal(scheduleView('?date=invalid&tab=unknown', day).date, day);
});

test('the month calendar includes leap days and adjacent dates in complete Monday-first weeks', () => {
  const cells = scheduleMonthDays('2028-02-29');
  assert.equal(cells.length, 35);
  assert.deepEqual(cells[0], { date: '2028-01-31', inMonth: false });
  assert.deepEqual(cells.at(-1), { date: '2028-03-05', inMonth: false });
  assert.equal(cells.filter(cell => cell.inMonth).length, 29);
  assert.equal(scheduleMonthStart('2026-12-31', 1), '2027-01-01');
  assert.equal(scheduleMonthStart('2027-01-01', -1), '2026-12-01');
});

test('owners see only their own bookings and keep legacy records after editing their name', () => {
  const profile = updateOwnerProfile({ id: 'owner-1', name: 'Mariam' }, { name: 'Mariam Hassan' }, 'new');
  const own = b('own', '10:00', 2, { ownerId: 'owner-1', owner: 'Old name' });
  const legacy = b('older', '12:00', 2, { owner: 'mariam' });
  const other = b('other', '14:00', 2, { ownerId: 'owner-2', owner: 'Mariam Hassan' });
  assert.deepEqual(getOwnerBookings([own, legacy, other, b('unknown', '15:00', 2)], profile), [own, legacy]);
  assert.deepEqual(getHelperBookings([
    { ...own, helperId: 'registered-helper' }, { ...other, helperId: 'another-helper', helper: 'Seif' },
  ], { name: 'Seif' }).map(booking => booking.id), ['own']);
});

test('timeline sorts appointments and merges occupied time without hiding overlaps', () => {
  const model = buildScheduleDay([
    b('late', '14:00', 2), b('together', '10:00', 1), b('early', '09:00', 3), b('touching', '12:00', 2),
  ], day, { now: earlier });
  assert.deepEqual(entries(model).map(row => [row.booking.id, row.concurrent]), [
    ['early', true], ['together', true], ['touching', false], ['late', false],
  ]);
  assert.deepEqual(gaps(model).map(row => [row.start, row.end]), [
    [dayBounds(day).start, +on('09:00')], [+on('16:00'), dayBounds(day).end],
  ]);
});

test('helper gaps reflect configured hours, unavailable days and unconfigured availability', () => {
  const helper = { available: true, days: [parseDate(day).getDay()], workWindow: { start: '10:00', end: '18:00' } };
  const full = buildScheduleDay([b('block', '10:00', 8)], day, { now: earlier, helper });
  assert.deepEqual(gaps(full).map(row => row.availability), ['outside', 'outside']);
  const partial = buildScheduleDay([b('too-early', '09:30', 1), b('mid', '13:00', 2)], day, { now: earlier, helper });
  assert.equal(entries(partial)[0].outsideAvailability, true);
  assert.deepEqual(gaps(partial).map(row => row.availability), ['outside', 'available', 'available', 'outside']);
  assert.equal(helperWorkHours(day, { ...helper, unavailableDates: [day] }).kind, 'unavailable');
  assert.equal(helperWorkHours(day, { ...helper, available: false }).kind, 'unavailable');
  assert.equal(helperWorkHours(day, {}).kind, 'unknown');
  assert.equal(helperWorkHours(day, { ...helper, days: [] }).kind, 'unavailable');
  assert.equal(helperWorkHours(day, { ...helper, days: [], availabilityType: 'dates', availableDates: [day] }).kind, 'working');
  assert.equal(helperWorkHours(day, { ...helper, availabilityType: 'dates', availableDates: [] }).kind, 'unavailable');
});

test('cross-midnight bookings keep the same record and clip occupied time to each calendar day', () => {
  const overnight = b('overnight', '23:00', 3);
  const endingAtMidnight = b('ends', '22:00', 2);
  const nextDate = shiftDate(day, 1);
  const model = buildScheduleDay([overnight, endingAtMidnight], nextDate, { now: earlier });
  const [entry] = entries(model);
  assert.deepEqual([entry.booking.id, entry.start, entry.end], [
    'overnight', dayBounds(nextDate).start, +new Date(nextDate + 'T02:00:00'),
  ]);
  assert.equal(entry.booking, overnight);
  assert.equal(countScheduleBookings([overnight, endingAtMidnight], day), 2);
  assert.equal(countScheduleBookings([overnight, endingAtMidnight], nextDate), 1);
  assert.equal(bookingTime(b('unknown', '10:00', undefined)).end, null);
  assert.equal(buildScheduleDay([b('unknown', '', 2)], day, { now: earlier }).unscheduled.length, 1);
});

test('the current-time marker belongs to its free interval and identifies ongoing bookings', () => {
  const booking = b('today', '09:00', 2, { status: 'Active' });
  const after = buildScheduleDay([booking], day, { now: on('11:30:32') });
  const gap = after.rows.find(row => row.currentTime);
  const marker = gap.currentTime;
  assert.equal(marker.start, +on('11:30'));
  assert.equal(marker.during, null);
  assert.ok(gap.start < marker.start && marker.start < gap.end);
  assert.equal(buildScheduleDay([booking], day, { now: on('10:30') }).rows.find(row => row.type === 'now').during[0].booking, booking);
  assert.equal(buildScheduleDay([], day, { now: earlier }).rows.some(row => row.type === 'now'), false);
});

test('pending requests stay off the timeline and shared transitions update filters and earnings', () => {
  const requested = b('request', '10:00', 2, { status: 'Requested', agreementVersion: 2, price: 450 });
  const cancelled = b('cancelled', '11:00', 1, { status: 'Cancelled' });
  const expired = b('expired', '10:00', 2, { status: 'Requested', date: '2030-01-01' });
  assert.equal(buildScheduleDay([requested, cancelled, expired], day, { now: earlier }).count, 0);
  assert.deepEqual(scheduleHistory([requested, cancelled, expired], 'Requests', earlier), [requested]);
  assert.deepEqual(scheduleHistory([requested, cancelled, expired], 'Cancelled', earlier).map(booking => booking.id).sort(), ['cancelled', 'expired']);
  assert.equal(scheduleStatus(requested, 'helper', earlier), 'New request');
  assert.equal(scheduleStatus(requested, 'owner', earlier), 'Awaiting response');
  assert.equal(scheduleStatus(expired, 'owner', earlier), 'Expired');
  let booking = requested;
  for (const [action, role, data] of [
    ['accept', 'helper'], ['sign', 'helper'], ['sign', 'owner'],
    ['equipment', 'owner', { equipmentTotal: 300 }], ['pay', 'owner', { paid: 750 }],
    ['start', 'helper'], ['complete', 'helper'],
  ]) booking = transitionBooking(booking, action, role, data, ['start','complete'].includes(action)?new Date(day+'T10:01'):undefined);
  assert.equal(scheduleGroup(booking, earlier), 'Active');
  assert.equal(scheduleStatus(booking, 'owner', earlier), 'Awaiting confirmation');
  assert.equal(getServiceEarnings(booking), 450);
  const completed = transitionBooking(booking, 'confirmCompletion', 'owner');
  assert.equal(scheduleGroup(completed, earlier), 'Completed');
  assert.equal(entries(buildScheduleDay([completed], day, { now: earlier }))[0].booking.id, requested.id);
});
