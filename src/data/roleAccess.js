import { getHelperBooking, getHelperConversation, helperHomePath } from './helperDashboard.js';
import { companyHasBooking, companyTeam } from './companyWorkspace.js';
import { teamChannelForPath, teamMessagePattern } from './bookingMessages.js';
import { isWithdrawalPath } from './helperEarnings.js';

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
  '/company/bookings',
  '/company/capacity', '/company/analytics', '/company/messages', '/company/issues',
]);
const companyHelperRoute = /^\/company\/helpers\/(new|[^/]+)(?:\/(personal|professional|work|availability|pricing|documents|review|submitted|edit|verification))?$/;
const companyRequestRoute = /^\/company\/requests\/([^/]+)$/;
const helperProfilePaths = new Set([
  '/account', '/helper/profile', '/helper/experience', '/helper/documents',
  '/helper/verification', '/helper/rates', '/helper/reviews', '/helper/passport', '/flow/support',
]);
const helperEarningsPaths = new Set(['/helper/earnings', '/helper/payments']);
const helperPaths = new Set([
  helperHomePath, '/helper/requests', ...helperProfilePaths, ...helperEarningsPaths,
]);
const bookingDetailPattern = /^\/flow\/bookings\/([^/]+)$/;
const operationalChatPattern = /^\/flow\/message\/([^/]+)$/;
const serviceModePattern = /^\/helper\/service\/([^/]+)$/;
const inFamily = (path, root) => path === root || path.startsWith(root + '/');

export const helperNavigation = [
  ['Home', helperHomePath, '1b54f.svg'],
  ['Bookings', '/schedule', 'be0b9.svg'],
  ['Messages', '/chats', 'chat'],
  ['Earnings', '/helper/earnings', 'wallet'],
  ['Profile', '/account', 'c94ae.svg'],
];
export const companyNavigation = [
  ['Home', '/company/dashboard', '1b54f.svg'],
  ['Helpers', '/company/helpers', 'team'],
  ['Bookings', '/company/bookings', 'be0b9.svg'],
  ['Requests', '/company/requests', 'requests'],
  ['Profile', '/account', 'c94ae.svg'],
];

export const tabPaths = {
  owner: ['/', '/store', '/monitoring', '/schedule', '/account'],
  helper: helperNavigation.map(([, path]) => path),
  company: companyNavigation.map(([, path]) => path),
};

export function ownerNavSelection(path) {
  if (['/store', '/orders', '/cart', '/checkout'].some(root => inFamily(path, root))) return 'Store';
  if (['/monitoring', '/flow/device'].some(root => inFamily(path, root)) || ['/flow/assistant', '/flow/devices'].includes(path)) return 'Monitoring';
  if (path === '/schedule' || inFamily(path, '/flow/bookings')) return 'Schedule';
  return path === '/account' ? 'Profile' : 'Home';
}

export function companyNavSelection(path) {
  if (inFamily(path, '/company/helpers')) return 'Helpers';
  if (inFamily(path, '/company/requests') || ['/company/issues','/company/messages'].includes(path) || operationalChatPattern.test(path) || teamMessagePattern.test(path)) return 'Requests';
  if (['/schedule','/company/bookings','/company/active','/company/completion','/company/capacity','/company/analytics'].includes(path) || inFamily(path, '/flow/bookings')) return 'Bookings';
  if (['/account','/company/profile','/company/verification','/flow/support'].includes(path)) return 'Profile';
  return 'Home';
}

export function isFocusedCompanyPath(path) {
  return inFamily(path, '/company/helpers/new') || /\/company\/helpers\/[^/]+\/(edit|verification)$/.test(path) || path === '/company/verification';
}

export function helperNavSelection(path) {
  if (inFamily(path, '/chats') || operationalChatPattern.test(path) || teamMessagePattern.test(path)) return 'Messages';
  if (inFamily(path, '/flow/bookings') || serviceModePattern.test(path) || path === '/schedule' || path === '/helper/requests') return 'Bookings';
  if (helperEarningsPaths.has(path) || isWithdrawalPath(path)) return 'Earnings';
  if (helperProfilePaths.has(path)) return 'Profile';
  return 'Home';
}

export function routeScope(path) {
  if (inFamily(path, '/helper/jobs') || inFamily(path, '/helper/applications')) return 'inactive';
  if (sharedPaths.has(path) || bookingDetailPattern.test(path) || operationalChatPattern.test(path) || teamMessagePattern.test(path)) return 'shared';
  if (helperPaths.has(path) || serviceModePattern.test(path) || isWithdrawalPath(path)) return 'helper';
  if (companyPaths.has(path) || companyHelperRoute.test(path) || companyRequestRoute.test(path)) return 'company';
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
  if (teamMessagePattern.test(path) && !teamChannelForPath(workflow, path)) {
    return role === 'helper' ? '/chats' : role === 'company' ? '/company/messages' : roleHomes[role];
  }
  if (role === 'helper') {
    const bookingId = (path.match(bookingDetailPattern) || path.match(serviceModePattern) || path.match(operationalChatPattern))?.[1];
    if (bookingId && !getHelperBooking(bookings, workflow.helper, bookingId)) return '/schedule';
    if (path === '/chats/conversation' &&
        !getHelperConversation(bookings, workflow.helper, location.search)) {
      return '/chats';
    }
  }
  if (role === 'company') {
    if (inFamily(path, '/chats')) return '/company/dashboard';
    const member = path.match(companyHelperRoute)?.[1];
    if (member && member !== 'new' && !companyTeam(workflow).some(item => String(item.id) === member)) return '/company/helpers';
    const bookingId = (path.match(companyRequestRoute) || path.match(bookingDetailPattern) || path.match(operationalChatPattern))?.[1];
    if (bookingId && !bookings.some(booking => String(booking.id) === bookingId && companyHasBooking(booking, workflow))) return '/company/requests';
  }
  return path === location.pathname ? null : path + (location.search || '') + (location.hash || '');
}

export function canShowModal(role, modal, pathname) {
  if (modal === 'language') return pathname === '/account';
  return modal === 'notifications' || (role === 'owner' && Boolean(modal));
}
