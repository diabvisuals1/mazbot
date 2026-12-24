import { dateFormatter } from "../data/language.js";
import { t } from "../data/messages.js";
import LiveInRoomDetails from '../components/LiveInRoomDetails.jsx';
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import Dialog from '../components/Dialog.jsx';
import { BrandVisual } from '../components/BrandVisual.jsx';
import { getHelperBooking, getServiceEarnings, helperBookingGroup, helperBookingStatus, helperConversationPath, helperHomePath, registeredHelperId } from '../data/helperDashboard.js';
import { localDate, transitionBooking } from '../data/workflow.js';
import { canStartService } from '../data/bookingState.js';
import { BookingActivity, CompanyContact, TermsComparison } from './Workplace.jsx';
import { Action, Card, Empty, Form, Input, Shell, Textarea, money } from './FlowControls.jsx';
import '../styles/helper-journey.css';

const dateFormat = dateFormatter('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const timeFormat = dateFormatter('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true });
const duration = booking => booking.requirements?.hours ?? booking.hours ?? 2;
const bookedPayment = booking => getServiceEarnings(booking) > 0 ? 'Payment recorded' : 'Payment pending';

function appointmentLabel(booking) {
  if (!booking) return 'Schedule to be confirmed';
  const date = new Date(booking.date + 'T12:00:00');
  const time = new Date(booking.date + 'T' + booking.time);
  if (!Number.isFinite(date.getTime())) return 'Schedule to be confirmed';
  return dateFormat.format(date) + (Number.isFinite(time.getTime()) ? ' · ' + timeFormat.format(time) : '');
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
  return phone && createPortal(<Dialog title={t(title)} sheet closing={closing} onExited={close} onClose={() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) close();
    else setClosing(true);
  }}><div className="booking-action-dialog">{children}</div></Dialog>, phone);
}

export function EditBookingTerms({ booking, submit, close }) {
  const terms = booking.proposal || booking;
  return <BookingSheet title={t("Suggest changes")} close={close}>
    <p>{t("Current terms · ")}{t(appointmentLabel(booking))} · {t(duration(booking))}{t(" hours · ")}{t(money(booking.price))}</p>
    <Form label={t("Send Changes")} submit={form => submit({
      date: form.date, time: form.time, price: Number(form.price), hours: Number(form.hours),
      terms: form.terms.trim(), changeNote: form.changeNote.trim(),
    })}>
      <Input label={t("Proposed price (EGP)")} name="price" type="number" min="1" max="100000" defaultValue={terms.price} required/>
      <div className="helper-form-pair">
        <Input label={t("Date")} name="date" type="date" min={localDate()} defaultValue={terms.date} required/>
        <Input label={t("Start time")} name="time" type="time" defaultValue={terms.time} required/>
      </div>
      <Input label={t("Service duration (hours)")} name="hours" type="number" min="0.5" max="24" step="0.5" defaultValue={terms.hours ?? duration(booking)} required/>
      <Textarea label={t("Service terms")} name="terms" defaultValue={terms.terms ?? booking.notes} maxLength={1200}/>
      <Textarea label={t("Additional notes")} name="changeNote" defaultValue={terms.changeNote || ''} maxLength={600}/>
    </Form>
  </BookingSheet>;
}

export function HelperBookingDetail({ id }) {
  const app = useApp(), go = useNavigate();
  const [sheet, setSheet] = useState(null), [error, setError] = useState('');
  const booking = getHelperBooking(app.bookings, app.workflow.helper, id);
  if (!booking) return <Shell title={t("Booking not available")}><Empty text={t("Choose a booking from your schedule.")} to="/schedule" action="View bookings"/></Shell>;
  const status = helperBookingStatus(booking);
  const modern = booking.agreementVersion === 2;
  const isClosed = helperBookingGroup(booking) === 'Cancelled';
  const pendingPayment = ['Agreement signed', 'Summary ready'].includes(status);
  const finished = ['Completed', 'Reviewed'].includes(status);
  const close = () => setSheet(null);
  const conflicts = status==='Requested' && !app.checkAppointment(booking,booking,app.workflow.helper);
  const submit = (event, data = {}) => {
    const terms = event === 'propose' ? data.proposal : event === 'acceptChanges' ? booking.proposal : booking;
    if (['accept', 'propose', 'acceptChanges', 'sign'].includes(event) && !app.checkAppointment(booking,terms,app.workflow.helper)) {
      throw Error('This time conflicts with your availability or another booking. Suggest a different time.');
    }
    const updated = transitionBooking(booking, event, 'helper', data);
    app.setBookings(old => old.map(b => b === booking ? updated : b));
    setError('');
    close();
  };
  const act = (event, data) => {
    try { submit(event, data); } catch (err) { setError(err.message); }
  };
  const summary = <Card tone="mint">
    <div className="helper-journey-summary"><BrandVisual context={booking.service}/><div><span className="flow-badge">{t(status)}</span><h2>{t(booking.service)}</h2><p>{t(booking.owner || 'House owner')}</p></div></div>
    <dl>
      <div><dt>{t("Schedule")}</dt><dd>{t(appointmentLabel(booking))}</dd></div>
      <div><dt>{t("Duration")}</dt><dd>{t(duration(booking))}{t(" hours")}</dd></div>
      <div><dt>{t("Service amount")}</dt><dd>{t(money(booking.price))}</dd></div>
    </dl>
    {booking.address && <p>{t(booking.address)}</p>}
    {booking.notes && <p className="helper-booking-notes">{t(booking.notes)}</p>}
    {booking.requirements?.workType && <p>{t(booking.requirements.workType)}{t(booking.requirements.duration && ' · ' + booking.requirements.duration)}</p>}
    <LiveInRoomDetails requirements={booking.requirements} />
    {(booking.requirements?.days || []).length > 0 && <p>{t(booking.requirements.days.map(day => ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][day]).join(' · '))}</p>}
    {booking.trialRequired && <p>{t("Includes a trial service.")}</p>}
  </Card>;
  const otherProposed = status === 'Changes proposed' && booking.proposalBy === 'owner';
  const openTerms = () => setSheet('terms');
  const confirmation = {
    decline: ['Decline this request?', 'This request will close and stay in your booking history.', 'Decline Request', () => act('decline')],
  }[sheet];

  return <Shell title={t("Booking details")}>
    {t(summary)}
    {status === 'Requested' && <>
      {conflicts&&<p className="flow-note">{t("This time overlaps your availability or another booking. Suggest a different time.")}</p>}
      <Action disabled={conflicts} onClick={() => act('accept')}>{t("Accept Request")}</Action>
      <Action secondary onClick={openTerms}>{t("Suggest Changes")}</Action>
      <Action secondary onClick={() => setSheet('decline')}>{t("Decline Request")}</Action>
    </>}
    {status === 'Changes proposed' && <Card tone="peach">
      <h2>{t(otherProposed ? 'The house owner suggested changes' : 'Awaiting a response')}</h2>
      <TermsComparison booking={booking}/>
      {otherProposed && <>
        <Action onClick={() => act('acceptChanges')}>{t("Accept Changes")}</Action>
        <Action secondary onClick={openTerms}>{t("Suggest Changes")}</Action>
        <Action secondary onClick={() => act('rejectChanges')}>{t("Decline Changes")}</Action>
      </>}
    </Card>}
    {status === 'Accepted' && <Card>
      <h2>{t("Service agreement")}</h2>
      <p>{t("Review the service, schedule and price above. If plans change, contact the house owner before the visit.")}</p>
      <dl><div><dt>{t("House owner")}</dt><dd>{t(booking.agreementAccepted?.owner ? 'Accepted' : 'Pending')}</dd></div><div><dt>{t("House helper")}</dt><dd>{t(booking.agreementAccepted?.helper ? 'Accepted' : 'Pending')}</dd></div></dl>
      {modern && !booking.agreementAccepted?.helper && <Action onClick={() => act('sign')}>{t("Accept Agreement")}</Action>}
      {modern && <Action secondary onClick={openTerms}>{t("Suggest Changes")}</Action>}
    </Card>}
    {pendingPayment && <Card tone="peach"><h2>{t("Awaiting payment")}</h2><p>{t("The house owner needs to confirm payment before the service can start.")}</p><strong>{t(money(booking.price))}{t(" expected earnings")}</strong></Card>}
    {status === 'Confirmed' && <Card tone="peach"><h2>{t("Booking confirmed")}</h2><p>{t(canStartService(booking) ? 'Ready to start' : 'Upcoming service')}</p><p>{t(bookedPayment(booking))} · {t(money(booking.price))}</p><Action to={'/helper/service/'+booking.id}>{t("Open Service Workspace")}</Action></Card>}
    {status === 'Trial' && <Card><h2>{t("Trial in progress")}</h2><p>{t("The house owner can decide whether to continue.")}</p></Card>}
    {status === 'Active' && <Card><h2>{t("Service in progress")}</h2><div className="flow-progress"><span>{t("Confirmed")}</span><span>{t("Started")}</span><span>{t("In progress")}</span></div><Action to={'/helper/service/'+booking.id}>{t("Open Service Workspace")}</Action></Card>}
    {status === 'Completion pending' && <Card><h2>{t("Awaiting completion confirmation")}</h2><p>{t("The house owner will confirm the service. Payment details are in Earnings.")}</p><Action secondary to="/helper/earnings">{t("View Earnings")}</Action></Card>}
    {status === 'Issue reported' && <Card><h2>{t("Support request saved")}</h2><p>{t(booking.issue)}</p></Card>}
    {finished && <Card tone="peach"><h2>{t("Service completed")}</h2><p>{t(money(getServiceEarnings(booking)))}{t(" recorded service earnings")}</p><p>{t(bookedPayment(booking))}</p><Action secondary to={booking.review ? '/helper/reviews' : '/helper/earnings'}>{t(booking.review ? 'See Review' : 'View Earnings')}</Action><Action to={helperHomePath}>{t("Done")}</Action></Card>}
    {isClosed && <Card><h2>{t(status === 'Expired' ? 'This request has expired' : status)}</h2>
      {status === 'Refund review' && <p>{t("Support is reviewing this booking’s payment.")}</p>}
      {status === 'Refunded' && <p>{t("Support has recorded a decision about this booking’s payment.")}</p>}
      <Action secondary to="/schedule?tab=Requests">{t("View booking requests")}</Action>
    </Card>}
    {error && <p className="flow-error" role="alert">{t(error)}</p>}
    {!isClosed && !finished && <Action secondary onClick={() => go(helperConversationPath(booking))}>{t("Message House Owner")}</Action>}
    {['Confirmed','Trial','Active','Completion pending'].includes(status) && <Action secondary onClick={() => setSheet('support')}>{t("Report a Problem")}</Action>}
    <CompanyContact booking={booking}/>
    <BookingActivity booking={booking}/>
    {sheet === 'terms' && <EditBookingTerms booking={booking} close={close} submit={proposal => submit('propose', { proposal })}/>}
    {sheet === 'support' && <BookingSheet title={t("Report a problem")} close={close}><Form label={t("Send to Support")} submit={data => {
      if (status === 'Completion pending') {
        const report = { id: crypto.randomUUID(), bookingId: booking.id, submittedBy: 'helper', helperId:app.workflow.helper.id||registeredHelperId,
          status: 'Open', text: data.issue, createdAt: new Date().toISOString() };
        app.setWorkflow(old => ({ ...old, reports: [...old.reports, report] }));
        app.setToast('Support request saved');
        close();
      } else submit('issue', { issue: data.issue });
    }}><Textarea label={t("What happened?")} name="issue" minLength={5} maxLength={1200} required/></Form></BookingSheet>}
    {confirmation && <BookingSheet title={t(confirmation[0])} close={close}><p>{t(confirmation[1])}</p>{error && <p className="flow-error" role="alert">{t(error)}</p>}<Action onClick={confirmation[3]}>{t(confirmation[2])}</Action><Action secondary onClick={close}>{t("Go Back")}</Action></BookingSheet>}
  </Shell>;
}
