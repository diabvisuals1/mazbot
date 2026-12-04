import { companyHasBooking, companyId, companyTeam } from './companyWorkspace.js';
import { isAssignedHelper, registeredHelperId } from './helperDashboard.js';

export function companyChannel(booking, workflow, channel) {
  if (!booking || !companyHasBooking(booking, workflow)) return null;
  const company = booking.companyId || companyId(workflow);
  const companyName = booking.assignedBy || workflow.company?.name || 'Company';
  const role = workflow.role;
  const isTeam = channel === 'helper' && (booking.helperId || booking.helper);
  if (channel === 'owner' && ['owner','company'].includes(role)) {
    return { key: `operations:${booking.id}:${company}:owner`, label: role === 'company' ? booking.owner || 'Homeowner' : 'Company' };
  }
  if (isTeam && (role === 'company' || (role === 'helper' && isAssignedHelper(booking, workflow.helper)))) {
    return { key:`operations:${booking.id}:${company}:helper:${isTeam}`, label:role==='company' ? booking.helper || 'House helper' : companyName };
  }
  return null;
}

export const companyMessagePath = (booking, channel) => '/flow/message/' + encodeURIComponent(booking.id) + '?channel=' + channel;

export const teamMessagePath = helperId => '/flow/team-message/' + encodeURIComponent(helperId);
export const teamMessagePattern = /^\/flow\/team-message\/([^/]+)$/;

export function teamChannelForPath(workflow, path) {
  const id = path.match(teamMessagePattern)?.[1];
  if (!id) return null;
  try { return teamChannel(workflow, decodeURIComponent(id)); }
  catch { return null; }
}

export function teamChannel(workflow, helperId = workflow.helper?.id || registeredHelperId) {
  const { role, helper, company } = workflow;
  if (role !== 'company' && (role !== 'helper' || !helper?.name || String(helper.id || registeredHelperId) !== String(helperId))) return null;
  if (!company?.name) return null;
  const member = companyTeam(workflow).find(item => item.companyId === companyId(workflow) && String(item.id) === String(helperId));
  if (!member) return null;

  const towardHelper = role === 'company';
  return {
    key: `team:${companyId(workflow)}:${member.id}`,
    label: towardHelper ? member.name : company.name,
    photo: towardHelper ? member.image : company.avatar,
    to: teamMessagePath(member.id),
  };
}

export function unreadOperationalMessages(messages, chatMeta, role, key) {
  const thread = messages?.[key] || [];
  const seen = chatMeta?.operationalRead?.[role]?.[key];
  return thread.slice(thread.findIndex(message => message.id === seen) + 1)
    .filter(message => message.sender && message.sender !== role).length;
}

export function operationalUpdates(app) {
  const { role } = app.workflow;
  const bookingUpdates = app.bookings.flatMap(booking=>['owner','helper'].flatMap(type=>{
    const channel=companyChannel(booking,app.workflow,type);
    if(!channel || !unreadOperationalMessages(app.messages, app.chatMeta, role, channel.key))return [];
    const latest=app.messages[channel.key].findLast(message => message.sender && message.sender !== role);
    return latest ?
      [{ key:channel.key,title:channel.label,detail:booking.service,to:companyMessagePath(booking,type),visual:'chat',at:latest.createdAt }] : [];
  }));
  const teamChannels = role === 'company' ? companyTeam(app.workflow).map(member => teamChannel(app.workflow, member.id)) : [teamChannel(app.workflow)];
  const teamUpdates = teamChannels.flatMap(channel => {
    if (!channel || !unreadOperationalMessages(app.messages, app.chatMeta, role, channel.key)) return [];
    const latest = app.messages[channel.key].findLast(message => message.sender && message.sender !== role);
    return [{ key: channel.key, title: channel.label, detail: latest.text, to: channel.to, visual:'chat', at:latest.createdAt }];
  });
  return [...teamUpdates, ...bookingUpdates];
}
