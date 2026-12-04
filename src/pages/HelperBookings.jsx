import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import Dialog from '../components/Dialog.jsx';
import { BrandVisual } from '../components/BrandVisual.jsx';
import { appointmentFits, getHelperBookings, getServiceEarnings, helperBookingGroup, helperBookingStatus, helperHomePath, isAssignedHelper } from '../data/helperDashboard.js';
import { localDate, roleNames, transitionBooking } from '../data/workflow.js';
import { Action, Card, Empty, Form, Input, Shell, Textarea, money } from './FlowControls.jsx';
import '../styles/helper-journey.css';

const groups = ['Requests', 'Upcoming', 'Active', 'Completed', 'Cancelled'];
const dateFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const timeFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true });
const duration = booking => booking.requirements?.hours ?? 2;
const bookedPayment = booking => getServiceEarnings(booking) > 0 ? 'Payment recorded' : 'Payment pending';

function appointmentLabel(booking) {
  const date = new Date(booking.date + 'T12:00:00');
  const time = new Date(booking.date + 'T' + booking.time);
  if (!Number.isFinite(date.getTime())) return 'Schedule to be confirmed';
  return dateFormat.format(date) + (Number.isFinite(time.getTime()) ? ' · ' + timeFormat.format(time) : '');
}

export function HelperBookings() {
  const app = useApp();
  const [query, setQuery] = useSearchParams();
  const tab = groups.includes(query.get('tab')) ? query.get('tab') : 'Requests';
  const date = query.get('date');
  const bookings = getHelperBookings(app.bookings, app.workflow.helper)
    .filter(b => date ? b.date === date : helperBookingGroup(b) === tab).reverse();
  return <Shell title="Bookings" subtitle={date ? appointmentLabel({ date }) : 'Your requests and services'}>
    <div className="helper-booking-tabs" aria-label="Booking category">
      {groups.map(group => <button key={group} aria-pressed={!date && tab === group} onClick={() => setQuery({ tab: group }, { replace: true })}>{group}</button>)}
    </div>
    {bookings.map(b => <Card key={b.id}>
      <div className="helper-journey-summary"><BrandVisual context={b.service}/><div><h2>{b.service}</h2><p>{b.owner || 'House owner'} · {helperBookingStatus(b)}</p></div></div>
      <p>{appointmentLabel(b)} · {duration(b)} hours</p>
      {b.address && <p>{b.address}</p>}
      <strong>{money(b.price)}</strong>
      <Action secondary to={'/flow/bookings/' + b.id}>View booking</Action>
    </Card>)}
    {!bookings.length && <Empty text={date ? 'No bookings for this day.' : 'No ' + tab.toLowerCase() + ' bookings.'} to={tab === 'Requests' && !date ? '/helper/jobs' : '/schedule?tab=Requests'} action={tab === 'Requests' && !date ? 'Find jobs' : 'View requests'}/>}
  </Shell>;
}

export function BookingSheet({ title, close, children }) {
  const [closing, setClosing] = useState(false);
  const phone = document.querySelector('.phone-frame .device');
  useEffect(() => {
    if (!phone) return;
    const sections = [...phone.querySelectorAll('.app-scroll, .shared-topbar, .bottom-nav')];
    const previous = sections.map(element => element.inert);
    for (const element of sections) element.inert = true;
    return () => sections.forEach((element, index) => { element.inert = previous[index]; });
  }, [phone]);
  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(close, 380);
    return () => clearTimeout(timer);
  }, [closing, close]);
  return phone && createPortal(<Dialog title={title} sheet closing={closing} onExited={close} onClose={() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) close();
    else setClosing(true);
  }}><div className="booking-action-dialog">{children}</div></Dialog>, phone);
}

export function EditBookingTerms({ booking, submit, close }) {
  const terms = booking.proposal || booking;
  return <BookingSheet title="Suggest changes" close={close}>
    <p>Current terms · {appointmentLabel(booking)} · {duration(booking)} hours · {money(booking.price)}</p>
    <Form label="Send Changes" submit={form => submit({
      date: form.date, time: form.time, price: Number(form.price), hours: Number(form.hours),
      terms: form.terms.trim(), changeNote: form.changeNote.trim(),
    })}>
      <Input label="Proposed price (EGP)" name="price" type="number" min="1" max="100000" defaultValue={terms.price} required/>
      <div className="helper-form-pair">
        <Input label="Date" name="date" type="date" min={localDate()} defaultValue={terms.date} required/>
        <Input label="Start time" name="time" type="time" defaultValue={terms.time} required/>
      </div>
      <Input label="Service duration (hours)" name="hours" type="number" min="0.5" max="24" step="0.5" defaultValue={terms.hours ?? duration(booking)} required/>
      <Textarea label="Service terms" name="terms" defaultValue={terms.terms ?? booking.notes} maxLength={1200}/>
      <Textarea label="Additional notes" name="changeNote" defaultValue={terms.changeNote || ''} maxLength={600}/>
    </Form>
  </BookingSheet>;
}

export function HelperBookingDetail({ id }) {
  const app = useApp(), go = useNavigate();
  const [sheet, setSheet] = useState(null), [error, setError] = useState('');
  const booking = app.bookings.find(b => String(b.id) === id && isAssignedHelper(b, app.workflow.helper));
  if (!booking) return <Shell title="Booking not available"><Empty text="Choose a booking from your schedule." to="/schedule" action="View bookings"/></Shell>;
  const status = helperBookingStatus(booking);
  const modern = booking.agreementVersion === 2;
  const isClosed = helperBookingGroup(booking) === 'Cancelled';
  const pendingPayment = ['Agreement signed', 'Summary ready'].includes(status);
  const finished = ['Completed', 'Reviewed'].includes(status);
  const close = () => setSheet(null);
  const submit = (event, data = {}) => {
    const terms = event === 'propose' ? data.proposal : event === 'acceptChanges' ? booking.proposal : booking;
    if (['accept', 'propose', 'acceptChanges', 'sign'].includes(event) && !appointmentFits(booking, terms, app.bookings, app.workflow.helper)) {
      throw Error('This time conflicts with your availability or another booking. Suggest a different time.');
    }
    const updated = transitionBooking(booking, event, 'helper', data);
    app.setBookings(old => old.map(b => b.id === booking.id ? updated : b));
    setError('');
    close();
  };
  const act = (event, data) => {
    try { submit(event, data); } catch (err) { setError(err.message); }
  };
  const chat = () => {
    app.setWorkflow(old => ({ ...old, selectedBooking: booking.id }));
    go('/chats/conversation');
  };
  const summary = <Card tone="mint">
    <div className="helper-journey-summary"><BrandVisual context={booking.service}/><div><span className="flow-badge">{status}</span><h2>{booking.service}</h2><p>{booking.owner || 'House owner'}</p></div></div>
    <dl>
      <div><dt>Schedule</dt><dd>{appointmentLabel(booking)}</dd></div>
      <div><dt>Duration</dt><dd>{duration(booking)} hours</dd></div>
      <div><dt>Service amount</dt><dd>{money(booking.price)}</dd></div>
    </dl>
    {booking.address && <p>{booking.address}</p>}
    {booking.notes && <p className="helper-booking-notes">{booking.notes}</p>}
    {booking.requirements?.workType && <p>{booking.requirements.workType}{booking.requirements.duration && ' · ' + booking.requirements.duration}</p>}
    {(booking.requirements?.days || []).length > 0 && <p>{booking.requirements.days.map(day => ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][day]).join(' · ')}</p>}
    {booking.trialRequired && <p>Includes a trial service.</p>}
  </Card>;
  const otherProposed = status === 'Changes proposed' && booking.proposalBy === 'owner';
  const openTerms = () => setSheet('terms');
  const confirmation = {
    decline: ['Decline this request?', 'This request will close and stay in your booking history.', 'Decline Request', () => act('decline')],
    start: ['Start this service?', 'The house owner will see that your service has started.', 'Start Service', () => act('start', { startedAt: new Date().toISOString() })],
    complete: ['Mark service as completed?', modern ? 'The house owner will be asked to confirm completion.' : 'This will record the service as completed.', 'Mark as Completed', () => act('complete', { completionRequestedAt: new Date().toISOString() })],
  }[sheet];

  return <Shell title="Booking details">
    {summary}
    {status === 'Requested' && <>
      <Action onClick={() => act('accept')}>Accept Request</Action>
      <Action secondary onClick={openTerms}>Suggest Changes</Action>
      <Action secondary onClick={() => setSheet('decline')}>Decline Request</Action>
    </>}
    {status === 'Changes proposed' && <Card tone="peach">
      <h2>{otherProposed ? 'The house owner suggested changes' : 'Awaiting a response'}</h2>
      <p>{appointmentLabel(booking.proposal)} · {booking.proposal?.hours ?? duration(booking)} hours</p>
      <strong>{money(booking.proposal?.price)}</strong>
      {booking.proposal?.terms && <p>{booking.proposal.terms}</p>}
      {booking.proposal?.changeNote && <p>{booking.proposal.changeNote}</p>}
      {otherProposed && <>
        <Action onClick={() => act('acceptChanges')}>Accept Changes</Action>
        <Action secondary onClick={openTerms}>Suggest Changes</Action>
        <Action secondary onClick={() => act('rejectChanges')}>Decline Changes</Action>
      </>}
    </Card>}
    {status === 'Accepted' && <Card>
      <h2>Service agreement</h2>
      <p>Review the service, schedule and price above. If plans change, contact the house owner before the visit.</p>
      <dl><div><dt>House owner</dt><dd>{booking.agreementAccepted?.owner ? 'Accepted' : 'Pending'}</dd></div><div><dt>House helper</dt><dd>{booking.agreementAccepted?.helper ? 'Accepted' : 'Pending'}</dd></div></dl>
      {modern && !booking.agreementAccepted?.helper && <Action onClick={() => act('sign')}>Accept Agreement</Action>}
      {modern && <Action secondary onClick={openTerms}>Suggest Changes</Action>}
    </Card>}
    {pendingPayment && <Card tone="peach"><h2>Awaiting payment</h2><p>The house owner needs to confirm payment before the service can start.</p><strong>{money(booking.price)} expected earnings</strong></Card>}
    {status === 'Confirmed' && <Card tone="peach"><h2>Booking confirmed</h2><p>{booking.date > localDate() ? 'Upcoming service' : 'Ready to start'}</p><p>{bookedPayment(booking)} · {money(booking.price)}</p><Action onClick={() => setSheet('start')}>{booking.trialRequired ? 'Start Trial' : 'Start Service'}</Action></Card>}
    {status === 'Trial' && <Card><h2>Trial in progress</h2><p>The house owner can decide whether to continue.</p></Card>}
    {status === 'Active' && <Card><h2>Service in progress</h2><div className="flow-progress"><span>Confirmed</span><span>Started</span><span>In progress</span></div><Action onClick={() => setSheet('complete')}>Mark as Completed</Action></Card>}
    {status === 'Completion pending' && <Card><h2>Awaiting completion confirmation</h2><p>The house owner will confirm the service. Payment details are in Earnings.</p><Action secondary to="/helper/earnings">View Earnings</Action></Card>}
    {status === 'Issue reported' && <Card><h2>Support request saved</h2><p>{booking.issue}</p></Card>}
    {finished && <Card tone="peach"><h2>Service completed</h2><p>{money(getServiceEarnings(booking))} recorded service earnings</p><p>{bookedPayment(booking)}</p><Action secondary to={booking.review ? '/helper/reviews' : '/helper/earnings'}>{booking.review ? 'See Review' : 'View Earnings'}</Action><Action to={helperHomePath}>Done</Action></Card>}
    {isClosed && <Card><h2>{status === 'Expired' ? 'This request has expired' : status}</h2><Action secondary to="/schedule?tab=Requests">View other requests</Action></Card>}
    {error && <p className="flow-error" role="alert">{error}</p>}
    {!isClosed && !finished && <Action secondary onClick={chat}>Chat with House Owner</Action>}
    {['Confirmed','Trial','Active','Completion pending'].includes(status) && <Action secondary onClick={() => setSheet('support')}>Report a Problem</Action>}
    {!!booking.history?.length && <details className="flow-card"><summary>Booking history</summary><ol className="flow-history">{booking.history.map((entry, index) => <li key={index}><strong>{entry.status}</strong><small>{roleNames[entry.role]} · {new Date(entry.at).toLocaleString('en-GB')}</small>{entry.proposal && <p>{appointmentLabel(entry.proposal)} · {money(entry.proposal.price)}{entry.proposal.changeNote && ' · ' + entry.proposal.changeNote}</p>}</li>)}</ol></details>}
    {sheet === 'terms' && <EditBookingTerms booking={booking} close={close} submit={proposal => submit('propose', { proposal })}/>}
    {sheet === 'support' && <BookingSheet title="Report a problem" close={close}><Form label="Send to Support" submit={data => {
      if (status === 'Completion pending') {
        app.setWorkflow(old => ({ ...old, reports: [...old.reports, { id: crypto.randomUUID(), bookingId: booking.id, status: 'Open', text: data.issue }] }));
        app.setToast('Support request saved');
        close();
      } else submit('issue', { issue: data.issue });
    }}><Textarea label="What happened?" name="issue" minLength={5} maxLength={1200} required/></Form></BookingSheet>}
    {confirmation && <BookingSheet title={confirmation[0]} close={close}><p>{confirmation[1]}</p>{error && <p className="flow-error" role="alert">{error}</p>}<Action onClick={confirmation[3]}>{confirmation[2]}</Action><Action secondary onClick={close}>Go Back</Action></BookingSheet>}
  </Shell>;
}
