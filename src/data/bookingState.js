export const transitions = {
  accept: { from:['Requested'], roles:['helper','company'], to:'Accepted' },
  decline: { from:['Requested'], roles:['helper','company'], to:'Declined' },
  propose: { from:['Requested','Changes proposed','Accepted'], roles:['owner','helper','company'], to:'Changes proposed' },
  acceptChanges: { from:['Changes proposed'], roles:['owner','helper','company'], to:'Accepted' },
  rejectChanges: { from:['Changes proposed'], roles:['owner','helper','company'], to:'Request closed' },
  sign: { from:['Accepted'], roles:['owner','helper','company'], to:'Agreement signed' },
  equipment: { from:['Agreement signed'], roles:['owner'], to:'Summary ready' },
  pay: { from:['Summary ready'], roles:['owner'], to:'Confirmed' },
  start: { from:['Confirmed'], roles:['helper','company'], to:b=>b.trialRequired?'Trial':'Active' },
  arrive: { from:['Confirmed'], roles:['helper'], to:'Confirmed' },
  task: { from:['Active','Trial'], roles:['helper'], to:b=>b.status },
  requestTime: { from:['Active'], roles:['helper'], to:'Active' },
  approveTime: { from:['Active'], roles:['owner'], to:'Active' },
  declineTime: { from:['Active'], roles:['owner'], to:'Active' },
  continue: { from:['Trial'], roles:['owner'], to:'Active' },
  issue: { from:['Active','Trial','Confirmed'], roles:['owner','helper'], to:'Issue reported' },
  resolve: { from:['Issue reported'], roles:['company'], to:'Active' },
  replace: { from:['Trial','Issue reported'], roles:['owner','company'], to:'Replacement requested' },
  end: { from:['Trial','Active','Issue reported'], roles:['owner','company'], to:'Ended' },
  refund: { from:['Ended'], roles:['owner','company'], to:'Refund review' },
  settleRefund: { from:['Refund review'], roles:['company'], to:'Refunded' },
  complete: { from:['Active'], roles:['helper','company'], to:b=>b.agreementVersion===2?'Completion pending':'Completed' },
  confirmCompletion: { from:['Completion pending'], roles:['owner'], to:'Completed' },
  review: { from:['Completed'], roles:['owner'], to:'Reviewed' },
  cancel: { from:['Requested','Changes proposed','Accepted'], roles:['owner'], to:'Cancelled' },
  assign: { from:['Requested','Replacement requested'], roles:['company'], to:b=>b.status==='Replacement requested'?'Accepted':'Requested' },
};
const party = role => role === 'owner' ? 'owner' : 'helper';

export function isBookingExpired(booking, now = new Date()) {
  return booking.status === 'Requested' && Boolean(booking.date) &&
    new Date(booking.date + 'T' + (booking.time || '23:59')).getTime() < now.getTime();
}

export function canStartService(booking, when = new Date()) {
  if (booking.status !== 'Confirmed') return false;
  const start = booking.date && new Date(booking.date + 'T' + (booking.time || '00:00')).getTime();
  return !booking.date || (Number.isFinite(start) && +when >= start);
}

export function bookingTasks(booking) {
  const tasks=booking.requirements?.tasks;
  return Array.isArray(tasks) ? [...new Set(tasks.filter(task=>typeof task==='string'&&task.trim()))] : [];
}

export function transitionBooking(booking, event, role, data={}, when=new Date()) {
  const t=transitions[event];
  if(!t || !t.from.includes(booking.status) || !t.roles.includes(role)) throw new Error('This action is not available for the current booking state.');
  const modern = booking.agreementVersion === 2;
  const actor = party(role);
  const proposer = booking.proposalBy || 'helper';
  const now = when.toISOString();
  if (modern && role==='company' && ['accept','decline','propose','acceptChanges','rejectChanges'].includes(event)) {
    throw new Error('The homeowner and helper must respond to the booking terms.');
  }
  if (modern && ['accept','propose','decline'].includes(event) && isBookingExpired(booking,when)) {
    throw new Error('This request has expired.');
  }
  if (event === 'propose' && ((booking.status === 'Requested' && actor === 'owner') ||
    (booking.status === 'Changes proposed' && actor === proposer))) {
    throw new Error('Wait for the other party to respond to the current terms.');
  }
  if (['acceptChanges','rejectChanges'].includes(event) && actor === proposer) {
    throw new Error('Only the recipient can respond to these changes.');
  }
  let status = typeof t.to === 'function' ? t.to(booking) : t.to;
  const changes = {};
  if (event === 'propose') {
    const { date, time, price, hours } = data.proposal || {};
    const proposedAt = new Date(date + 'T' + time).getTime();
    if (modern && (!Number.isFinite(proposedAt) || proposedAt <= +when || !Number.isFinite(price) || price <= 0 ||
      (hours != null && (!Number.isFinite(hours) || hours <= 0 || hours > 24)))) {
      throw new Error('Enter a valid date, time, price and duration.');
    }
    Object.assign(changes, { proposalBy: actor, agreementAccepted: {} });
  }
  if (event === 'acceptChanges') {
    if (modern && !(new Date(booking.proposal?.date + 'T' + booking.proposal?.time).getTime() > +when)) {
      throw new Error('That proposed time has passed. Suggest a new time.');
    }
    const { date, time, price, hours, terms, changeNote } = booking.proposal;
    Object.assign(changes, {
      date: date ?? booking.date, time: time ?? booking.time, price: price ?? booking.price, changeNote, proposal: null, proposalBy: null, agreementAccepted: {},
      ...(terms != null && { notes: terms }),
      ...(hours != null && { hours }),
      ...(booking.requirements && { requirements: {
        ...booking.requirements,
        date: date ?? booking.date,
        time: time ?? booking.time,
        hours: hours ?? booking.requirements.hours,
        notes: terms ?? booking.requirements.notes,
      } }),
    });
  }
  if (event === 'sign') {
    if (!modern && actor !== 'owner') throw new Error('This agreement is waiting for the homeowner.');
    if (modern) {
      if (role === 'company') throw new Error('The house owner and helper must accept the agreement.');
      if (booking.agreementAccepted?.[actor]) throw new Error('You have already accepted this agreement.');
      const agreementAccepted = { ...booking.agreementAccepted, [actor]: now };
      changes.agreementAccepted = agreementAccepted;
      if (agreementAccepted.owner && agreementAccepted.helper) {
        changes.agreedAt = now;
        if (booking.replacementAssignment && Number(booking.paid) >= Number(booking.price) + Number(booking.equipmentTotal || 0)) status = 'Confirmed';
      }
      else status = 'Accepted';
    }
  }
  if (event === 'issue') changes.statusBeforeIssue = booking.status;
  if (['start','arrive'].includes(event) && modern && !canStartService(booking,when)) {
    throw new Error('This service opens at the scheduled start time.');
  }
  if (event === 'start') changes.startedAt = booking.startedAt || data.startedAt || now;
  if (event === 'arrive') {
    if (booking.arrivedAt) throw new Error('Arrival has already been recorded.');
    changes.arrivedAt = now;
  }
  if (event === 'task') {
    if (!bookingTasks(booking).includes(data.task) || typeof data.done !== 'boolean') throw new Error('Choose a task on this booking.');
    const completed = new Set(booking.completedTasks || []);
    if (completed.has(data.task) === data.done) throw new Error('This task is already up to date.');
    if (data.done) completed.add(data.task);
    else completed.delete(data.task);
    changes.completedTasks = Array.from(completed);
  }
  if (event === 'requestTime') {
    if (booking.extensionRequest || ![15,30,45,60].includes(data.minutes)) throw new Error('Choose additional time after the pending request is resolved.');
    const hours = Number(booking.requirements?.hours ?? booking.hours ?? 0);
    if (!(hours > 0 && hours + data.minutes / 60 <= 24)) throw new Error('Additional time must fit within a 24-hour service.');
    changes.extensionRequest = { minutes:data.minutes, at:now };
  }
  if (event === 'approveTime' || event === 'declineTime') {
    if (!booking.extensionRequest) throw new Error('There is no additional time request to review.');
    changes.extensionRequest = null;
    if (event === 'approveTime') {
      changes.hours = Number(booking.requirements?.hours ?? booking.hours ?? 0) + booking.extensionRequest.minutes / 60;
      changes.requirements = { ...booking.requirements, hours:changes.hours };
    }
  }
  if (event === 'complete') changes.extensionRequest = null;
  if (modern && event === 'resolve') {
    status = booking.statusBeforeIssue || 'Active';
    changes.statusBeforeIssue = null;
  }
  const entry = {
    event, status, role, at: now,
    ...(event === 'propose' && { proposal: data.proposal }),
    ...(event === 'assign' && { helperId: data.helperId, helper: data.helper, previousHelper: booking.helper }),
    ...(event === 'task' && { detail: data.task + (data.done ? ' completed' : ' reopened') }),
    ...(['requestTime','approveTime','declineTime'].includes(event) && { detail: (data.minutes ?? booking.extensionRequest.minutes) + ' minutes' }),
  };
  const eventData = ['task','requestTime'].includes(event) ? {} : data;
  return { ...booking, ...eventData, ...changes, status, history: [...(booking.history || []), entry] };
}
