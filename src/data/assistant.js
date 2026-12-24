import { getMonitoringVisit } from './monitoring.js';
import { getLanguage } from './language.js';
import { localDigits, t } from './messages.js';

export const ASSISTANT_COPY_VERSION = 3;
export const agentArtwork = '/assets/assistant/orb.webp';

const workspaceActions = {
  schedule: { icon: 'helper', label: 'Open my schedule', detail: 'Visits & booking details', to: '/schedule' },
  profile: { icon: 'helper', label: 'Open profile', detail: 'Profile and account settings', to: '/account' },
  messages: { icon: 'spark', label: 'Open messages', detail: 'Reopen your conversations', to: '/chats' },
  earnings: { icon: 'spark', label: 'Open earnings', detail: 'Review earnings and payments', to: '/helper/earnings' },
  requests: { icon: 'helper', label: 'Open company requests', detail: 'Review and assign booking requests', to: '/company/requests' },
  team: { icon: 'helper', label: 'Open your team', detail: 'Profiles and availability', to: '/company/helpers' },
  companyMessages: { icon: 'spark', label: 'Open company messages', detail: 'Reopen your conversations', to: '/company/messages' },
  support: { icon: 'heart', label: 'Help & support', detail: 'Get help using Mazbot', to: '/flow/support' },
  roles: { icon: 'helper', label: 'Choose your role', detail: 'Find the right Mazbot workspace', to: '/roles' },
};

function getWorkspaceReply(question, scope) {
  const answer = (text, ...actions) => ({ text: t(text), actions, tag: 'Mazbot AI', locale: getLanguage().code, copyVersion: ASSISTANT_COPY_VERSION });
  const { schedule, profile, messages, earnings, requests, team, companyMessages, support, roles } = workspaceActions;
  if (scope === 'guest') {
    return answer('I can explain how to get started with Mazbot and choose the right account type.', roles, support);
  }
  if (/support|problem|issue|مشكلة|دعم/.test(question)) {
    return answer('Open the Safety Center for help with a booking or account issue.', support);
  }
  if (scope === 'company') {
    if (/message|chat|رسائ|شات/.test(question)) return answer('Open your company inbox to see your conversations.', companyMessages);
    if (/team|availability|helper|profile|فريق|مساعد|إتاحة/.test(question)) return answer('Check your team for helper profiles and availability.', team);
    if (/request|book|schedule|طلب|حجز|موعد/.test(question)) return answer('Review incoming requests or check the company schedule.', requests, schedule);
    return answer('I can help you find your team, booking requests, messages and schedule.', team, requests, companyMessages);
  }
  if (/earn|payment|wallet|balance|أرباح|فلوس|رصيد|سحب/.test(question)) return answer('Open Earnings to review your payments and available balance.', earnings);
  if (/message|chat|رسائ|شات/.test(question)) return answer('Open Messages to see conversations for your work.', messages);
  if (/profile|availability|rate|verif|بروفايل|إتاحة|سعر|توثيق/.test(question)) return answer('Open your profile to manage your information, rates and availability.', profile);
  if (/schedule|book|visit|موعد|جدول|حجز/.test(question)) return answer('Open your schedule to see your bookings and upcoming visits.', schedule);
  return answer('I can help you find your bookings, messages, earnings and profile settings.', schedule, messages, earnings, profile);
}

export function getAssistantReply(question, app = {}) {
  const q = String(question || '').toLowerCase();
  const scope = app.assistantScope || app.workflow?.role || 'owner';
  if (scope !== 'owner') return getWorkspaceReply(q, scope);
  const devices = Array.isArray(app.workflow?.devices) ? app.workflow.devices : [];
  const bookings = Array.isArray(app.bookings) ? app.bookings : [];
  const online = devices.filter(d => d.online), offline = devices.filter(d => !d.online);
  const locale = getLanguage().code;
  const ar = locale === 'ar';
  const cameraText = devices.length
    ? `Your camera list shows ${online.length} of ${devices.length} cameras online.${offline.length ? ` ${offline.map(d => d.name).join(', ')} ${offline.length === 1 ? 'is' : 'are'} marked offline.` : ' All cameras are connected.'}`
    : 'There are no cameras in your camera list yet.';
  const cameraSummary = ar
    ? devices.length ? `الكاميرات المتصلة: ${localDigits(online.length)} من ${localDigits(devices.length)}.${offline.length ? ' غير متصلة: ' + offline.map(d => t(d.name)).join('، ') + '.' : ' كل الكاميرات شغالة.'}`
      : 'مفيش كاميرات في قائمتك لسه.'
    : cameraText;
  const cameras = { icon: 'camera', label: 'Explore my cameras', detail: 'Room views & connection status', to: '/monitoring/cameras' };
  const helper = { icon: 'helper', label: 'Message your helper', detail: 'Get an update directly', to: '/chats' };
  const room = devices.find(d => q.includes(String(d.name).toLowerCase()) || q.includes(String(d.id).toLowerCase()) || (ar && q.includes(t(d.name))));
  const visit = getMonitoringVisit(app);
  const activity = String(visit.activity || visit.status).replace(/\s*·\s*saved update/gi, '');
  const visitText = `${visit.helperName}’s visit is marked ${String(visit.status).toLowerCase()}. ${activity}.${visit.startLabel && visit.startLabel !== 'Not set' ? ` Start time: ${visit.startLabel}.` : ''}`;
  const visitSummary = ar
    ? `حالة زيارة ${t(visit.helperName)}: ${t(visit.status)}.${visit.startLabel && visit.startLabel !== 'Not set' ? ' وقت البداية: ' + t(visit.startLabel) + '.' : ''}`
    : visitText;
  const answer = (text, actions, tag) => ({ text, actions, tag, locale, copyVersion: ASSISTANT_COPY_VERSION });

  if (/store|order|product|checkout|cart|متجر|منتج|سلة|طلبات الشراء/.test(q)) return answer(
    t('Open the store to browse products, or check your orders from your profile.'),
    [{ icon: 'heart', label: 'Store', detail: 'Browse all products', to: '/store' }, workspaceActions.profile],
    'Store',
  );
  if (/support|problem|issue|مشكلة|دعم/.test(q)) return answer(t('Open the Safety Center for help with a booking or account issue.'), [workspaceActions.support], 'Help & support');
  if (/profile|settings|language|لغة|بروفايل|إعدادات/.test(q)) return answer(t('Open your profile to manage account details and language.'), [workspaceActions.profile], 'Profile');
  if (/schedule|bookings?|upcoming|next visit|موعد|جدول|حجوزات/.test(q)) return answer(
    ar ? bookings.length ? `عدد حجوزاتك: ${localDigits(bookings.length)}. افتح المواعيد عشان تراجع التواريخ والمساعدين وحالة كل طلب.` : 'جدولك فاضي. لما تحجز مساعد هتلاقي طلباتك وزياراتك الجاية هنا.'
      : bookings.length ? `You have ${bookings.length} booking${bookings.length === 1 ? '' : 's'}. Open your schedule to review dates, helpers and each request’s status.` : 'Your schedule is clear. Once you book a helper, you’ll find your requests and upcoming visits here.',
    [{ icon: 'helper', label: 'Open my schedule', detail: 'Visits & booking details', to: '/schedule' }], 'Your schedule',
  );
  if (room && !/helper|doing|arriv|clean|activity|هيلبر|بيعمل/.test(q)) return answer(
    ar ? room.online ? `كاميرا ${t(room.name)} متصلة. افتح معاينة الغرفة عشان تشوفها بـ٣٦٠ درجة وتراجع تفاصيل الاتصال.` : `كاميرا ${t(room.name)} مش متصلة. اتأكد من الكهرباء والواي فاي، وبعدها جرّب توصلها من تطبيق الكاميرا.`
      : room.online ? `The ${room.name} camera is marked online. Open its room view to explore the space in 360° and check the connection details.` : `The ${room.name} camera is marked offline. Check that it has power and a Wi-Fi connection, then reconnect it using your camera provider’s app.\n\nYou can open its details below.`,
    [{ icon: 'camera', label: ar ? 'افتح ' + t(room.name) : `Open ${room.name}`, detail: room.online ? 'Room view & camera details' : 'Offline camera details', to: '/flow/device/' + encodeURIComponent(room.id) }, cameras], `${room.name} · ${room.online ? 'Online' : 'Offline'}`,
  );
  if (/offline|disconnect|not working|connection|reconnect|مش شغال|مفصول|غير متصل/.test(q)) return answer(cameraSummary + '\n\n' + (ar ? 'لو كاميرا مش متصلة، راجع الكهرباء والواي فاي وبعدين وصّلها من تطبيق الكاميرا.' : 'For an offline camera, check its power and Wi-Fi first, then reconnect it in your camera provider’s app.'), [cameras], 'Connection guide');
  if (/camera|connected|360|room|كاميرا|اوض/.test(q) && !/helper|doing|arriv|clean|activity|هيلبر|بيعمل/.test(q)) return answer(cameraSummary + '\n\n' + (ar ? 'اختار غرفة عشان تشوفها بـ٣٦٠ درجة وتراجع تفاصيل كاميرتها.' : 'Choose a room to explore its 360° view and camera details.'), [cameras], 'Camera overview');
  if (/find|match|hire|book|حجز|دور|لاقي/.test(q)) return answer(ar ? 'خلّينا نلاقي المساعد المناسب لبيتك. اختار الخدمة والأيام والميزانية. تقدر تقارن الحسابات قبل ما تبعت طلب حجز.' : 'Let’s find someone who fits your home. Tell us the service, your preferred days and your budget. You can compare profiles before sending a booking request.', [{ icon: 'heart', label: 'Let’s find your match', detail: 'Your needs, your perfect fit', to: '/flow/requirements' }], 'A helping hand');
  if (/helper|doing|arriv|clean|activity|هيلبر|بيعمل|مساعد/.test(q)) return answer(visitSummary + '\n\n' + (ar ? 'لو محتاج تحديث مباشر، ابعت رسالة لمساعدك.' : 'For a personal update, send your helper a message.'), [helper, { icon: 'camera', label: 'Explore your home', detail: 'Rooms & camera details', to: '/monitoring/cameras' }], 'Helper update');
  if (/home|check|okay|summary|update|safe|بيت|ملخص/.test(q)) return answer(cameraSummary + '\n\n' + visitSummary + '\n\n' + (ar ? 'افتح الكاميرات أو راسل مساعدك عشان تعرف التفاصيل.' : 'Open your cameras or message your helper for a closer look.'), [cameras, helper], 'Your home at a glance');
  if (/thank|شكرا|شكر/.test(q)) return answer(ar ? 'العفو! تحب تعرف إيه كمان عن بيتك؟' : 'You’re welcome. A little less to think about, a little more peace of mind. What would you like to explore next?', [cameras], 'Here for your home');
  return answer(t('I can help you find services, review bookings and cameras, or navigate the store and your profile.'), [cameras, { icon: 'heart', label: 'Find my match', detail: 'Start with what your home needs', to: '/flow/requirements' }], 'Let’s explore');
}

function allowedAction(action, scope) {
  if (!action || typeof action.label !== 'string' || typeof action.to !== 'string') return false;
  if (action.to === '/flow/support') return true;
  if (scope === 'guest') return action.to === '/roles';
  if (action.to === '/schedule' || action.to === '/account') return true;
  if (scope === 'helper') return ['/chats', '/helper/earnings'].includes(action.to);
  if (scope === 'company') return ['/company/requests', '/company/helpers', '/company/messages'].includes(action.to);
  return ['/monitoring/cameras', '/monitoring', '/flow/requirements', '/chats', '/store'].includes(action.to) ||
    /^\/flow\/device\/(living|entrance|kitchen|bedroom)$/.test(action.to);
}

export function restoreAssistantMessages(saved, app = {}) {
  if (!Array.isArray(saved)) return [];
  let previousQuestion = '';
  return saved.filter(m => m && ['user', 'assistant'].includes(m.role) && typeof m.id === 'string' && typeof m.text === 'string' && m.text.length <= 4000).slice(-40).map(m => {
    const message = {
      id: m.id, role: m.role, text: m.text, tag: typeof m.tag === 'string' ? m.tag : '', copyVersion: m.copyVersion, locale: m.locale || 'en',
      actions: Array.isArray(m.actions) ? m.actions.filter(action => allowedAction(action, app.assistantScope || app.workflow?.role || 'owner')).map(a => ({ label: a.label, to: a.to, detail: typeof a.detail === 'string' ? a.detail : '', icon: typeof a.icon === 'string' ? a.icon : 'spark' })) : [],
    };
    if (message.role === 'user') { previousQuestion = message.text; return message; }
    // Refresh only obsolete generated responses. User-authored content is retained exactly.
    if (previousQuestion && (message.copyVersion !== ASSISTANT_COPY_VERSION || message.locale !== getLanguage().code)) {
      return { ...message, ...getAssistantReply(previousQuestion, app) };
    }
    return message;
  });
}
