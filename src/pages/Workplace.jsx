import { dateFormatter } from "../data/language.js";
import { t } from "../data/messages.js";
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import { bookingTasks, canStartService, transitionBooking } from '../data/bookingState.js';
import { bookingStage } from '../data/operations.js';
import { companyChannel, companyMessagePath } from '../data/bookingMessages.js';
import { bookingTime } from '../data/schedule.js';
import { helperConversationPath } from '../data/helperDashboard.js';
import { Action, Card, Check, Empty, Form, Select, Shell, Textarea, money } from './FlowControls.jsx';
import './workplace.css';

const timeFormat = dateFormatter('en-GB', { dateStyle:'medium', timeStyle:'short' });
const eventLabels = { arrive:'Arrival recorded', start:'Service started', task:'Checklist updated', requestTime:'Additional time requested',
  approveTime:'Additional time approved', declineTime:'Additional time declined', resolve:'Issue resolved', assign:'Helper assigned' };
const bookingPath = booking => '/flow/bookings/' + encodeURIComponent(booking.id);
const onlineSnapshot = () => navigator.onLine;
function subscribeConnection(update) {
  window.addEventListener('online',update);
  window.addEventListener('offline',update);
  return ()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update);};
}

export function OfflineNotice() {
  const online=useSyncExternalStore(subscribeConnection,onlineSnapshot,()=>true);
  return online ? null : <p className="flow-note" role="status">{t("Offline. Changes in this workspace are saved on this device.")}</p>;
}

export function TermsComparison({ booking }) {
  if (!booking.proposal) return null;
  const proposal = booking.proposal;
  const hours = booking.requirements?.hours ?? booking.hours;
  const fields = [
    ['Date', booking.date, proposal.date], ['Start time',booking.time,proposal.time],
    ['Hours', hours, proposal.hours], ['Service amount',money(booking.price),proposal.price!=null?money(proposal.price):null],
    ['Requirements',booking.notes,proposal.terms],
  ].filter(([,before,after]) => after != null && String(after) !== String(before ?? ''));
  return <>{fields.length>0&&<dl className="work-diff">{fields.map(([label,before,after])=><div key={label}>
    <dt>{t(label)}</dt><dd><del>{t(before ?? 'To be confirmed')}</del><strong>{t(after || 'Removed')}</strong></dd>
  </div>)}</dl>}{proposal.changeNote&&<p>{t(proposal.changeNote)}</p>}{!fields.length&&!proposal.changeNote&&<p>{t("No changes to the original terms.")}</p>}</>;
}

export function BookingActivity({ booking }) {
  const [,next] = bookingStage(booking);
  const events = booking.history || [];
  return <details className="flow-card"><summary>{t("Booking activity")}</summary>
    {next&&<p>{next}</p>}
    {events.length ? <ol className="flow-history">{[...events].reverse().map((entry,index)=><li key={index}>
      <strong>{t(eventLabels[entry.event]||entry.status)}</strong>
      <small>{t([entry.role,Number.isFinite(Date.parse(entry.at))?timeFormat.format(new Date(entry.at)):null].filter(Boolean).join(' · '))}</small>
      {entry.detail&&<p>{t(entry.detail)}</p>}
    </li>)}</ol>:<p>{t("Updates will appear here.")}</p>}
  </details>;
}

export function CompanyContact({ booking }) {
  const { workflow } = useApp();
  const channel = workflow.role === 'helper' ? 'helper' : 'owner';
  return companyChannel(booking,workflow,channel)
    ? <Action secondary to={companyMessagePath(booking,channel)}>{t("Message Company")}</Action> : null;
}

export function OperationalConversation({ id }) {
  const app = useApp();
  const [params] = useSearchParams();
  const booking = app.bookings.find(item=>String(item.id)===id);
  const channel = companyChannel(booking,app.workflow,params.get('channel'));
  const [text,setText] = useState('');
  const { setChatMeta }=app, role=app.workflow.role;
  const latest=channel&&app.messages[channel.key]?.at(-1);
  const key=channel?.key, latestId=latest?.id;
  useEffect(()=>{
    if(!key || latestId==null)return;
    setChatMeta(current=>current.operationalRead?.[role]?.[key]===latestId?current:
      {...current,operationalRead:{...current.operationalRead,[role]:{...current.operationalRead?.[role],[key]:latestId}}});
  },[key,latestId,role,setChatMeta]);
  if (!channel) return <Shell title={t("Conversation")}><Empty text={t("This conversation is unavailable for this account.")} to="/schedule" action="View bookings"/></Shell>;
  const messages=app.messages[channel.key] || [];
  function send(event) {
    event.preventDefault();
    const message=text.trim();
    if(!message)return;
    app.setMessages(current=>({...current,[channel.key]:[...(current[channel.key]||[]),
      { id:crypto.randomUUID(), text:message, sender:app.workflow.role, createdAt:new Date().toISOString() }]}));
    setText('');
  }
  return <Shell title={t(channel.label)} subtitle={t(booking.service)}>
    <OfflineNotice/>
    <Card><h2>{t(channel.label)}</h2><p>{t(booking.service)} · {t(booking.date)}</p><Action secondary to={bookingPath(booking)}>{t("View booking")}</Action></Card>
    <section className="work-messages" role="log" aria-label={t('Messages with '+channel.label)} aria-live="polite">
      {t(messages.length ? messages.map(message=><p key={message.id} className={'message '+(message.sender===app.workflow.role?'outgoing':'incoming')}>{message.text}</p>)
        : <p>{t("Use this conversation to coordinate the booking.")}</p>)}
    </section>
    <form className="work-compose" onSubmit={send}>
      <Textarea label={t("Message")} name="message" value={text} maxLength={1200} onChange={event=>setText(event.target.value)} required/>
      <Action type="submit" disabled={!text.trim()}>{t("Send message")}</Action>
    </form>
  </Shell>;
}

function SpeakRequirements({ tasks, booking }) {
  const [language,setLanguage]=useState('en');
  const [feedback,setFeedback]=useState('');
  const engine=typeof window!=='undefined' ? window.speechSynthesis : null;
  useEffect(()=>()=>engine?.cancel(),[engine]);
  if(!engine || !window.SpeechSynthesisUtterance || !tasks.length) return null;
  function read() {
    const voice=engine.getVoices().find(item=>item.lang.toLowerCase().startsWith(language));
    if(!voice) { setFeedback('No matching voice is available on this device.'); return; }
    const message=language==='ar' && /[\u0600-\u06ff]/.test(tasks.join(' ')) ? tasks.join('، ') :
      language==='ar' ? `عدد مهام الخدمة ${tasks.length}. موعد الخدمة ${booking.time || ''}. تفاصيل المهام مكتوبة على الشاشة.` :
      `Scheduled for ${booking.time || 'the agreed time'}. Tasks: ${tasks.join(', ')}.`;
    const speech=new window.SpeechSynthesisUtterance(message);
    speech.voice=voice;
    speech.lang=voice.lang;
    speech.onerror=()=>setFeedback('Playback is unavailable. The checklist is still available below.');
    setFeedback('');
    engine.cancel();engine.speak(speech);
  }
  return <details className="flow-card"><summary>{t("Listen to service information")}</summary>
    <Select label={t("Voice language")} value={language} onChange={event=>setLanguage(event.target.value)}><option value="en">{t("English")}</option><option value="ar">العربية</option></Select>
    <Action secondary onClick={read}>{t("Read aloud")}</Action>{feedback&&<p role="status">{t(feedback)}</p>}
  </details>;
}

export function ServiceWorkspace({ id }) {
  const app=useApp();
  const booking=app.bookings.find(item=>String(item.id)===id);
  const [now,setNow]=useState(Date.now);
  const [error,setError]=useState('');
  const [complete,setComplete]=useState(false);
  const running=['Active','Trial'].includes(booking?.status);
  useEffect(()=>{
    if(!running && booking?.status!=='Confirmed') return;
    const timer=setInterval(()=>setNow(Date.now()),running?1000:15000);
    return ()=>clearInterval(timer);
  },[running,booking?.status]);
  if(!booking || app.workflow.role!=='helper') return <Shell title={t("Service workspace")}><Empty text={t("This service is unavailable for this account.")} to="/schedule" action="View bookings"/></Shell>;
  const tasks=bookingTasks(booking);
  const start=Date.parse(booking.startedAt), finish=Date.parse(booking.completionRequestedAt||booking.completedAt);
  const elapsed=Number.isFinite(start)?Math.max(0,Math.floor(((Number.isFinite(finish)?finish:now)-start)/1000)):null;
  const completed=tasks.filter(task=>booking.completedTasks?.includes(task)).length;
  const ready=canStartService(booking,new Date(now));
  function change(event,data) {
    try {
      const next=transitionBooking(booking,event,'helper',data);
      app.setBookings(current=>current.map(item=>item===booking?next:item));
      setError('');setComplete(false);
    } catch(e) { setError(e.message); }
  }
  return <Shell title={t("Service workspace")} subtitle={t(booking.owner)}>
    <OfflineNotice/>
    <Card tone="mint"><h2>{t(booking.service)}</h2><p>{t(booking.date)} · {t(booking.time)}</p>
      <dl><div><dt>{t("Status")}</dt><dd>{t(booking.status)}</dd></div><div><dt>{t("Scheduled duration")}</dt><dd>{t(booking.requirements?.hours??booking.hours??'Not set')}{t(" hours")}</dd></div>
        {elapsed!=null&&<div><dt>{t("Elapsed")}</dt><dd>{t(Math.floor(elapsed/3600))} h {t(Math.floor(elapsed%3600/60))}{t(" min")}</dd></div>}</dl>
      {booking.arrivedAt&&<p>{t("Arrival recorded at ")}{t(timeFormat.format(Date.parse(booking.arrivedAt)))}.</p>}
      {booking.status==='Confirmed'&&(!ready?<p>{t("Start opens at the scheduled time.")}</p>:<>
        {!booking.arrivedAt&&<Action secondary onClick={()=>change('arrive')}>{t("Confirm arrival")}</Action>}
        <Action onClick={()=>change('start')}>{t(booking.trialRequired?'Start trial':'Start service')}</Action>
      </>)}
    </Card>
    {tasks.length>0&&<Card><h2>{t("Service checklist")}</h2><p>{completed}{t(" of ")}{t(tasks.length)}{t(" completed")}</p>
      <progress className="work-metric-bar" value={completed} max={tasks.length} aria-label={t("Tasks complete")}/>
      {tasks.map(task=><Check key={task} disabled={!running} checked={booking.completedTasks?.includes(task)||false}
        onChange={event=>change('task',{task,done:event.target.checked})}>{task}</Check>)}</Card>}
    <SpeakRequirements booking={booking} tasks={tasks}/>
    {booking.status==='Active' && <Card><h2>{t("Additional time")}</h2>
      {booking.extensionRequest ? <p>{t("Waiting for the homeowner to review ")}{t(booking.extensionRequest.minutes)}{t(" additional minutes.")}</p> :
        <Form label={t("Request additional time")} submit={fields=>change('requestTime',{minutes:Number(fields.minutes)})}>
          <Select label={t("Additional time")} name="minutes">{[15,30,45,60].map(value=><option key={value} value={value}>{t(value)}{t(" minutes")}</option>)}</Select>
          <p>{t("The homeowner approves any change. The agreed price stays the same.")}</p>
        </Form>}
      {complete ? <><p>{t("The homeowner will be asked to confirm completion.")}</p><Action onClick={()=>change('complete',{completionRequestedAt:new Date().toISOString()})}>{t("Confirm completion request")}</Action><Action secondary onClick={()=>setComplete(false)}>{t("Keep working")}</Action></>:
        <Action secondary onClick={()=>setComplete(true)}>{t("Mark as completed")}</Action>}
    </Card>}
    {error&&<p role="alert" className="flow-error">{t(error)}</p>}
    <div className="flow-toolbar"><Action secondary to={helperConversationPath(booking)}>{t("Contact homeowner")}</Action><CompanyContact booking={booking}/></div>
    <Action secondary to={'/flow/support?booking='+encodeURIComponent(booking.id)}>{t("Safety and support")}</Action>
    <Action secondary to={bookingPath(booking)}>{t("Booking details")}</Action>
    <BookingActivity booking={booking}/>
  </Shell>;
}

export function ServiceProgress({ booking, onApproval }) {
  const tasks=bookingTasks(booking);
  if (!booking.arrivedAt && !booking.startedAt && !tasks.length && !booking.extensionRequest) return null;
  return <Card><h2>{t("Service progress")}</h2>
    {booking.arrivedAt&&<p>{t("Arrival recorded at ")}{t(timeFormat.format(Date.parse(booking.arrivedAt)))}.</p>}
    {tasks.map(task=><p key={task}>{t(booking.completedTasks?.includes(task)?'✓ ':'')}{task}</p>)}
    {booking.extensionRequest&&<><h3>{t("Additional time requested")}</h3><p>{t(booking.extensionRequest.minutes)}{t(" minutes · ")}{t(money(booking.price))}{t(" agreed price")}</p>
      {onApproval&&<div className="flow-toolbar"><Action onClick={()=>onApproval('approveTime')}>{t("Approve time")}</Action><Action secondary onClick={()=>onApproval('declineTime')}>{t("Decline")}</Action></div>}</>}
  </Card>;
}
