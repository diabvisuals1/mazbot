import assert from 'node:assert/strict';
import test from 'node:test';
import { getHelperBookings, getHelperUnread, getServiceEarnings, helperThreadKey } from '../src/data/helperDashboard.js';
import { getOwnerBookings } from '../src/data/ownerBookings.js';
import { getPersonaNotifications } from '../src/data/personaNotifications.js';
import { initializePrototypeData } from '../src/data/prototypeData.js';
import { buildScheduleDay, scheduleHistory } from '../src/data/schedule.js';

const initialWorkflow = {
  role: 'owner', onboarded: false, authenticated: false,
  helper: { name: '', documents: [], verification: 'Not submitted' },
  company: { name: '', documents: [], verification: 'Not submitted' },
  team: [], orders: [], jobs: [], applications: [],
};
const products = ['Blood pressure monitor', 'Ramp'].map(key => ({ key, name: key, price: 300 }));
const now = new Date(2026, 11, 4, 11, 45);
const today = '2026-12-04';

function memoryStorage(initial = {}) {
  const store = new Map();
  const storage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
  const read = key => JSON.parse(storage.getItem('mazbot:' + key));
  const write = (key, value) => storage.setItem('mazbot:' + key, JSON.stringify(value));
  Object.entries(initial).forEach(([key, value]) => write(key, value));
  return { storage, read, write };
}

test('initial data shares bookings, messages and role-specific events', () => {
  const { storage, read } = memoryStorage();
  initializePrototypeData(storage, { initialWorkflow, products, now });
  const workflow = read('workflow');
  const bookings = read('bookings');
  const owner = getOwnerBookings(bookings, read('profile'));
  const assigned = getHelperBookings(bookings, workflow.helper);
  assert.equal(owner.length, 10);
  assert.equal(assigned.filter(booking => !owner.includes(booking)).length, 2);
  assert.equal(scheduleHistory(assigned, 'Requests', now).length, 4);
  assert.equal(buildScheduleDay(assigned, today, { now }).count, 3);
  assert.equal(assigned.filter(booking => booking.review).reduce((sum, booking) => sum + getServiceEarnings(booking), 0), 850);
  const request = assigned.find(booking => booking.id === 'weekend-request-sample');
  assert.ok(owner.includes(request));
  const messages = read('messages');
  assert.equal(messages[helperThreadKey(request)].length, 2);
  const chatMeta = {};
  assert.equal(getHelperUnread(messages, chatMeta, request), 2);
  const helper = getPersonaNotifications({ workflow: { ...workflow, role: 'helper' }, bookings, messages, chatMeta }, today);
  assert.ok(helper.some(item => item.key === 'message-' + request.id));
  assert.ok(!helper.some(item => item.visual === 'order'));
  assert.equal(workflow.orders.length, 2);
  assert.equal(workflow.authenticated, false);
  assert.equal(workflow.onboarded, false);
  assert.equal(workflow.helper.documents.length, 0);
});

test('initial data keeps saved records and never restores removed sample data', () => {
  const profile = { id: 'existing-owner', name: 'Nour' };
  const bookings = [{ id: 'existing-booking', ownerId: profile.id }];
  const messages = { 'booking:existing-booking': [{ id: 'message', text: 'See you tomorrow' }] };
  const workflow = { ...initialWorkflow, role: 'helper', onboarded: true,
    helper: { name: 'Ahmed', ready: false, documents: ['identity.pdf'] }, orders: [{ id: 'existing-order' }] };
  const { storage, read, write } = memoryStorage({ profile, bookings, messages, workflow });
  initializePrototypeData(storage, { initialWorkflow, products, now });
  assert.deepEqual(read('bookings'), bookings);
  assert.deepEqual(read('messages'), messages);
  assert.deepEqual(read('profile'), profile);
  assert.deepEqual(read('workflow').helper, workflow.helper);
  assert.deepEqual(read('workflow').orders, workflow.orders);
  assert.equal(read('workflow').role, 'helper');

  write('bookings', []);
  initializePrototypeData(storage, { initialWorkflow, products, now });
  assert.deepEqual(read('bookings'), []);
});
