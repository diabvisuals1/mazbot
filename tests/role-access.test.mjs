import test from 'node:test';
import assert from 'node:assert/strict';
import { authPaths, canShowModal, helperNavigation, helperNavSelection, roleRouteRedirect, routeScope } from '../src/data/roleAccess.js';
import { getPersonaNotifications } from '../src/data/personaNotifications.js';

const helper = { name: 'Seif', verification: 'Under review' };
const workflow = role => ({ role, helper, onboarded: true });
const location = path => new URL(path, 'https://mazbot.local');
const redirect = (path, role, bookings) => roleRouteRedirect(location(path), workflow(role), bookings);
const assigned = {
  id: 'for-seif', helperId: 'registered-helper', helper: 'Seif', owner: 'House owner A',
  service: 'Cleaning', date: '2099-01-10', status: 'Reviewed', paidAt: '2099-01-10',
  completedAt: '2099-01-11', review: { rating: 5, text: 'Great' },
};
const other = { ...assigned, id: 'another-booking', helperId: 'other-helper', owner: 'House owner B' };

test('helper navigation has five destinations, a wallet icon and active states for nested screens', () => {
  assert.deepEqual(helperNavigation.map(([label, path]) => [label, path]), [
    ['Home', '/helper/home'], ['Bookings', '/schedule'], ['Messages', '/chats'],
    ['Earnings', '/helper/earnings'], ['Profile', '/account'],
  ]);
  assert.equal(helperNavigation.find(([label]) => label === 'Earnings')[2], 'wallet');
  for (const [label, path] of helperNavigation) {
    assert.equal(helperNavSelection(path), label);
    assert.equal(redirect(path, 'helper'), null);
  }
  assert.equal(helperNavSelection('/flow/bookings/for-seif'), 'Bookings');
  assert.equal(helperNavSelection('/chats/conversation'), 'Messages');
  assert.equal(helperNavSelection('/helper/payments'), 'Earnings');
  assert.equal(helperNavSelection('/helper/verification'), 'Profile');
  assert.equal(helperNavSelection('/flow/support'), 'Profile');
});

test('owner-only and inactive paths stay out of the helper and company workspaces', () => {
  const ownerPaths = [
    '/store', '/store/categories', '/store/product', '/store/monitoring', '/cart', '/checkout',
    '/orders', '/orders/old-order', '/monitoring', '/monitoring/tracking', '/monitoring/cameras?room=living',
    '/flow/devices', '/flow/device/living', '/flow/assistant', '/services',
    '/helpers', '/helpers/profile', '/helpers/filters', '/flow/requirements',
    '/flow/prepare/location', '/flow/prepare/budget', '/booking',
  ];
  for (const path of ownerPaths) {
    assert.equal(redirect(path, 'helper'), '/helper/home', path);
    assert.equal(redirect(path, 'company'), '/company/dashboard', path);
    assert.equal(redirect(path, 'owner'), null, path);
  }
  for (const path of ['/helper/jobs', '/helper/jobs/old-post', '/helper/applications']) {
    assert.equal(routeScope(path), 'inactive');
    assert.equal(redirect(path, 'helper'), '/helper/home');
  }
  assert.equal(redirect('/company/jobs', 'company'), null);
  assert.equal(redirect('/company/jobs', 'helper'), '/helper/home');
  assert.equal(redirect('/helper/rates', 'owner'), '/');
  assert.equal(redirect('/helper/rates', 'company'), '/company/dashboard');
});

test('the helper can open only their bookings and booking messages, independent of stale selections', () => {
  const bookings = [assigned, other];
  const current = { ...workflow('helper'), selectedBooking: other.id };
  assert.equal(roleRouteRedirect(location('/flow/bookings/for-seif'), current, bookings), null);
  assert.equal(roleRouteRedirect(location('/flow/bookings/another-booking'), current, bookings), '/schedule');
  assert.equal(roleRouteRedirect(location('/chats/conversation'), current, bookings), '/chats');
  assert.equal(roleRouteRedirect(location('/chats/conversation?booking=another-booking'), current, bookings), '/chats');
  assert.equal(roleRouteRedirect(location('/chats/conversation?booking=for-seif'), current, bookings), null);
  assert.equal(roleRouteRedirect(location('/chats/conversation?booking=not-found'), current, bookings), '/chats');
  assert.equal(redirect('/flow/bookings/for-seif/', 'helper', bookings), '/flow/bookings/for-seif');
  assert.equal(redirect('/flow/bookings/for-seif', 'owner', bookings), null);
});

test('role switching preserves common entry points and gates previously opened owner panels', () => {
  for (const role of ['owner', 'helper', 'company']) {
    for (const path of [...authPaths, '/roles', '/complete-profile', '/account', '/flow/support']) {
      assert.equal(redirect(path, role), null);
    }
    assert.equal(canShowModal(role, 'notifications'), true);
  }
  for (const modal of ['cart-sheet', 'store-filters', 'product-preview', 'favorites', 'camera', 'settings', 'alerts', 'chat-filters']) {
    assert.equal(canShowModal('owner', modal), true);
    assert.equal(canShowModal('helper', modal), false);
  }
  assert.equal(redirect('/store?return=1', 'helper'), '/helper/home');
  assert.equal(redirect('/helper/home', 'owner'), '/');
  assert.equal(roleRouteRedirect(location('/'), { ...workflow('owner'), onboarded: false }), '/start');
});

test('helper notifications are account-scoped and every deep link passes access checks', () => {
  const data = {
    workflow: { ...workflow('helper'),
      orders: [{ id: 'store-order', status: 'Confirmed' }],
      reports: [
        { id: 'own-support', submittedBy: 'helper', status: 'Resolved' },
        { id: 'own-booking-support', bookingId: assigned.id, status: 'Open' },
        { id: 'owner-support', submittedBy: 'owner', bookingId: assigned.id, status: 'Open' },
        { id: 'other-report', bookingId: other.id, status: 'Open' },
      ],
    },
    bookings: [assigned, other],
    messages: {
      'booking:for-seif': [{ id: 'm1', sender: 'owner', createdAt: '2099-01-12' }],
      'booking:another-booking': [{ id: 'm2', sender: 'owner', createdAt: '2099-01-12' }],
    },
    chatMeta: {},
  };
  const items = getPersonaNotifications(data, '2099-01-01');
  assert.deepEqual(items.map(item => item.key).sort(), [
    'booking-for-seif', 'earnings-for-seif', 'message-for-seif', 'payment-for-seif',
    'review-for-seif', 'support-own-booking-support', 'support-own-support', 'verification',
  ]);
  for (const item of items) assert.equal(roleRouteRedirect(location(item.to), data.workflow, data.bookings), null);
  assert.equal(items.find(item => item.key === 'message-for-seif').to, '/chats/conversation?booking=for-seif');
  assert.equal(items.find(item => item.key === 'message-for-seif').at, '2099-01-12');
  assert.ok(getPersonaNotifications({...data, workflow: {...data.workflow, role: 'owner'}}, '2099-01-01')
    .some(item => item.to === '/orders/store-order'));
});
