import { getHelperBooking, getHelperConversation, helperHomePath } from './helperDashboard.js';

export const roleHomes = { owner: '/', helper: helperHomePath, company: '/company/dashboard' };
export const authPaths = ['/start', '/onboarding', '/onboarding/2', '/onboarding/3', '/auth', '/signup', '/forgot-password', '/verify'];

const sharedPaths = new Set([
  ...authPaths, '/roles', '/complete-profile', '/account', '/schedule',
  '/chats', '/chats/all', '/chats/conversation', '/flow/bookings', '/flow/support',
]);
const ownerFamilies = ['/store', '/orders', '/monitoring', '/helpers', '/flow/device', '/flow/prepare'];
const ownerPaths = new Set([
  '/', '/cart', '/checkout', '/services', '/booking', '/flow/devices',
  '/flow/assistant', '/flow/requirements',
]);
const companyPaths = new Set([
  '/company/dashboard', '/company/helpers', '/company/requests', '/company/active',
  '/company/completion', '/company/profile', '/company/verification', '/company/jobs',
]);
const helperProfilePaths = new Set([
  '/account', '/helper/profile', '/helper/experience', '/helper/documents',
  '/helper/verification', '/helper/rates', '/helper/reviews', '/flow/support',
]);
const helperEarningsPaths = new Set(['/helper/earnings', '/helper/payments']);
const helperPaths = new Set([
  helperHomePath, '/helper/requests', ...helperProfilePaths, ...helperEarningsPaths,
]);
const bookingDetailPattern = /^\/flow\/bookings\/([^/]+)$/;
const inFamily = (path, root) => path === root || path.startsWith(root + '/');

export const helperNavigation = [
  ['Home', helperHomePath, '1b54f.svg'],
  ['Bookings', '/schedule', 'be0b9.svg'],
  ['Messages', '/chats', 'chat'],
  ['Earnings', '/helper/earnings', 'wallet'],
  ['Profile', '/account', 'c94ae.svg'],
];

export function helperNavSelection(path) {
  if (inFamily(path, '/chats')) return 'Messages';
  if (inFamily(path, '/flow/bookings') || path === '/schedule' || path === '/helper/requests') return 'Bookings';
  if (helperEarningsPaths.has(path)) return 'Earnings';
  if (helperProfilePaths.has(path)) return 'Profile';
  return 'Home';
}

export function routeScope(path) {
  if (inFamily(path, '/helper/jobs') || inFamily(path, '/helper/applications')) return 'inactive';
  if (sharedPaths.has(path) || bookingDetailPattern.test(path)) return 'shared';
  if (helperPaths.has(path)) return 'helper';
  if (companyPaths.has(path)) return 'company';
  if (ownerPaths.has(path) || ownerFamilies.some(root => inFamily(path, root))) return 'owner';
  return 'unknown';
}

export function roleRouteRedirect(location, workflow, bookings = []) {
  const path = location.pathname.replace(/\/+$/, '') || '/';
  const role = workflow.role;
  if (path === '/' && !workflow.onboarded) return '/start';
  const scope = routeScope(path);
  if (scope !== 'shared' && scope !== role) {
    return roleHomes[role] || '/roles';
  }
  if (role === 'helper') {
    const bookingId = path.match(bookingDetailPattern)?.[1];
    if (bookingId && !getHelperBooking(bookings, workflow.helper, bookingId)) return '/schedule';
    if (path === '/chats/conversation' &&
        !getHelperConversation(bookings, workflow.helper, location.search)) {
      return '/chats';
    }
  }
  return path === location.pathname ? null : path + (location.search || '') + (location.hash || '');
}

export function canShowModal(role, modal) {
  return modal === 'notifications' || (role === 'owner' && Boolean(modal));
}
