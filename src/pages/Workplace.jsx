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

const timeFormat = new Intl.DateTimeFormat('en-GB', { dateStyle:'medium', timeStyle:'short' });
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
  return online ? null : <p className="flow-note" role="status">Offline. Changes in this workspace are saved on this device.</p>;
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
    <dt>{label}</dt><dd><del>{before ?? 'To be confirmed'}</del><strong>{after || 'Removed'}</strong></dd>
  </div>)}</dl>}{proposal.changeNote&&<p>{proposal.changeNote}</p>}{!fields.length&&!proposal.changeNote&&<p>No changes to the original terms.</p>}</>;
}

export function BookingActivity({ booking }) {
  const [,next] = bookingStage(booking);
  const events = booking.history || [];
  return <details className="flow-card"><summary>Booking activity</summary>
    {next&&<p>{next}</p>}
    {events.length ? <ol className="flow-history">{[...events].reverse().map((entry,index)=><li key={index}>
      <strong>{eventLabels[entry.event]||entry.status}</strong>
      <small>{[entry.role,Number.isFinite(Date.parse(entry.at))?timeFormat.format(new Date(entry.at)):null].filter(Boolean).join(' · ')}</small>
      {entry.detail&&<p>{entry.detail}</p>}
    </li>)}</ol>:<p>Updates will appear here.</p>}
  </details>;
}

export function CompanyContact({ booking }) {
  const { workflow } = useApp();
  const channel = workflow.role === 'helper' ? 'helper' : 'owner';
  return companyChannel(booking,workflow,channel)
    ? <Action secondary to={companyMessagePath(booking,channel)}>Message Company</Action> : null;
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
  if (!channel) return <Shell title="Conversation"><Empty text="This conversation is unavailable for this account." to="/schedule" action="View bookings"/></Shell>;
  const messages=app.messages[channel.key] || [];
  function send(event) {
    event.preventDefault();
    const message=text.trim();
    if(!message)return;
    app.setMessages(current=>({...current,[channel.key]:[...(current[channel.key]||[]),
      { id:crypto.randomUUID(), text:message, sender:app.workflow.role, createdAt:new Date().toISOString() }]}));
    setText('');
  }
  return <Shell title={channel.label} subtitle={booking.service}>
    <OfflineNotice/>
    <Card><h2>{channel.label}</h2><p>{booking.service} · {booking.date}</p><Action secondary to={bookingPath(booking)}>View booking</Action></Card>
    <section className="work-messages" role="log" aria-label={'Messages with '+channel.label} aria-live="polite">
      {messages.length ? messages.map(message=><p key={message.id} className={'message '+(message.sender===app.workflow.role?'outgoing':'incoming')}>{message.text}</p>)
        : <p>Use this conversation to coordinate the booking.</p>}
    </section>
    <form className="work-compose" onSubmit={send}>
      <Textarea label="Message" name="message" value={text} maxLength={1200} onChange={event=>setText(event.target.value)} required/>
      <Action type="submit" disabled={!text.trim()}>Send message</Action>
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
  return <details className="flow-card"><summary>Listen to service information</summary>
    <Select label="Voice language" value={language} onChange={event=>setLanguage(event.target.value)}><option value="en">English</option><option value="ar">العربية</option></Select>
    <Action secondary onClick={read}>Read aloud</Action>{feedback&&<p role="status">{feedback}</p>}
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
  if(!booking || app.workflow.role!=='helper') return <Shell title="Service workspace"><Empty text="This service is unavailable for this account." to="/schedule" action="View bookings"/></Shell>;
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
  return <Shell title="Service workspace" subtitle={booking.owner}>
    <OfflineNotice/>
    <Card tone="mint"><h2>{booking.service}</h2><p>{booking.date} · {booking.time}</p>
      <dl><div><dt>Status</dt><dd>{booking.status}</dd></div><div><dt>Scheduled duration</dt><dd>{booking.requirements?.hours??booking.hours??'Not set'} hours</dd></div>
        {elapsed!=null&&<div><dt>Elapsed</dt><dd>{Math.floor(elapsed/3600)} h {Math.floor(elapsed%3600/60)} min</dd></div>}</dl>
      {booking.arrivedAt&&<p>Arrival recorded at {timeFormat.format(Date.parse(booking.arrivedAt))}.</p>}
      {booking.status==='Confirmed'&&(!ready?<p>Start opens at the scheduled time.</p>:<>
        {!booking.arrivedAt&&<Action secondary onClick={()=>change('arrive')}>Confirm arrival</Action>}
        <Action onClick={()=>change('start')}>{booking.trialRequired?'Start trial':'Start service'}</Action>
      </>)}
    </Card>
    {tasks.length>0&&<Card><h2>Service checklist</h2><p>{completed} of {tasks.length} completed</p>
      <progress className="work-metric-bar" value={completed} max={tasks.length} aria-label="Tasks complete"/>
      {tasks.map(task=><Check key={task} disabled={!running} checked={booking.completedTasks?.includes(task)||false}
        onChange={event=>change('task',{task,done:event.target.checked})}>{task}</Check>)}</Card>}
    <SpeakRequirements booking={booking} tasks={tasks}/>
    {booking.status==='Active' && <Card><h2>Additional time</h2>
      {booking.extensionRequest ? <p>Waiting for the homeowner to review {booking.extensionRequest.minutes} additional minutes.</p> :
        <Form label="Request additional time" submit={fields=>change('requestTime',{minutes:Number(fields.minutes)})}>
          <Select label="Additional time" name="minutes">{[15,30,45,60].map(value=><option key={value} value={value}>{value} minutes</option>)}</Select>
          <p>The homeowner approves any change. The agreed price stays the same.</p>
        </Form>}
      {complete ? <><p>The homeowner will be asked to confirm completion.</p><Action onClick={()=>change('complete',{completionRequestedAt:new Date().toISOString()})}>Confirm completion request</Action><Action secondary onClick={()=>setComplete(false)}>Keep working</Action></>:
        <Action secondary onClick={()=>setComplete(true)}>Mark as completed</Action>}
    </Card>}
    {error&&<p role="alert" className="flow-error">{error}</p>}
    <div className="flow-toolbar"><Action secondary to={helperConversationPath(booking)}>Contact homeowner</Action><CompanyContact booking={booking}/></div>
    <Action secondary to={'/flow/support?booking='+encodeURIComponent(booking.id)}>Safety and support</Action>
    <Action secondary to={bookingPath(booking)}>Booking details</Action>
    <BookingActivity booking={booking}/>
  </Shell>;
}

export function ServiceProgress({ booking, onApproval }) {
  const tasks=bookingTasks(booking);
  if (!booking.arrivedAt && !booking.startedAt && !tasks.length && !booking.extensionRequest) return null;
  return <Card><h2>Service progress</h2>
    {booking.arrivedAt&&<p>Arrival recorded at {timeFormat.format(Date.parse(booking.arrivedAt))}.</p>}
    {tasks.map(task=><p key={task}>{booking.completedTasks?.includes(task)?'✓ ':''}{task}</p>)}
    {booking.extensionRequest&&<><h3>Additional time requested</h3><p>{booking.extensionRequest.minutes} minutes · {money(booking.price)} agreed price</p>
      {onApproval&&<div className="flow-toolbar"><Action onClick={()=>onApproval('approveTime')}>Approve time</Action><Action secondary onClick={()=>onApproval('declineTime')}>Decline</Action></div>}</>}
  </Card>;
}
