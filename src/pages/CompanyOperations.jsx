import { dateFormatter } from "../data/language.js";
import { t } from "../data/messages.js";
import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import { companyId, companyTeam } from '../data/companyWorkspace.js';
import { bookingMetrics, bookingStage, dayCapacity } from '../data/operations.js';
import { companyChannel, companyMessagePath, teamChannel, unreadOperationalMessages } from '../data/bookingMessages.js';
import { dateKey, parseDate, shiftDate, weekStart } from '../data/schedule.js';
import { CompanyAction, CompanyChips, CompanyEmpty, CompanyPage, CompanyPill } from './CompanyControls.jsx';
import { Input, money } from './FlowControls.jsx';
import { timeRange } from './SchedulePage.jsx';

const dayLabel = dateFormatter('en-GB', { weekday:'short', day:'numeric', month:'short' });
const linkFor = booking => '/flow/bookings/' + encodeURIComponent(booking.id);

export function TeamCapacity() {
  const app=useApp(), today=dateKey(new Date());
  const [params,setParams]=useSearchParams(), [period,setPeriod]=useState('Day');
  const date=parseDate(params.get('date')) ? params.get('date') : today;
  const helperId=params.get('helper');
  const team=companyTeam(app.workflow).filter(person=>!helperId||person.id===helperId);
  const days=period==='Day'?[date]:Array.from({length:7},(_,index)=>shiftDate(weekStart(date),index));
  return <CompanyPage>
    <CompanyChips label={t("Capacity period")} options={['Day','Week']} value={period} onSelect={setPeriod}/>
    <Input label={t("Schedule date")} type="date" value={date} onChange={event=>{
      if(parseDate(event.target.value)){const next=new URLSearchParams(params);next.set('date',event.target.value);setParams(next);}
    }}/>
    {helperId&&<CompanyAction secondary to={'/company/capacity?date='+date}>{t("View full team")}</CompanyAction>}
    {!team.length&&<CompanyEmpty title={t("No team members")} action="Manage Helpers" to="/company/helpers"/>}
    {team.map(helper=><section className="company-form-card" key={helper.id}>
      <h2>{t(helper.name)}</h2>
      {days.map(day=>{
        const capacity=dayCapacity(helper,app.bookings,day);
        const total=capacity.total?Math.round(100*capacity.occupied/capacity.total):null;
        return <details className="work-capacity-day" key={day} open={period==='Day'}>
          <summary>{t(dayLabel.format(parseDate(day)))} · {t(capacity.intervals.length)}{t(" booked")}{t(capacity.conflicts.length?' · Conflict':'')}</summary>
          {total!=null&&<><meter className="work-metric-bar" min="0" max="100" value={total} aria-label={t(`${helper.name} utilization ${total}%`)}/><p>{total}% scheduled, including travel buffers</p></>}
          {capacity.kind==='unavailable'&&<p>{t("Unavailable or on leave")}</p>}
          {capacity.kind==='unknown'&&<p>{t("Working hours have yet to be set.")}</p>}
          {capacity.free.length>0&&<p>{t("Available · ")}{t(capacity.free.map(slot=>timeRange(slot)).join(' · '))}</p>}
          {capacity.intervals.map(slot=><Link className="company-history-link" key={slot.booking.id} to={linkFor(slot.booking)}>{t(slot.booking.service)}<small>{t(timeRange(slot))} · {t(slot.booking.status)}</small></Link>)}
          {capacity.conflicts.length>0&&<p role="status">{t("Review overlaps and travel buffers before proposing a new time.")}</p>}
        </details>;
      })}
      <CompanyAction secondary to={'/company/helpers/'+encodeURIComponent(helper.id)}>{t("View helper")}</CompanyAction>
    </section>)}
  </CompanyPage>;
}

export function CompanyAnalytics() {
  const app=useApp(),today=dateKey(new Date());
  const [period,setPeriod]=useState('This month');
  const records=app.bookings.filter(booking=>period==='All time'||(booking.date||'').slice(0,7)===today.slice(0,7));
  const metrics=bookingMetrics(records);
  const team=companyTeam(app.workflow), demand=new Map();
  records.forEach(booking=>demand.set(booking.service,(demand.get(booking.service)||0)+1));
  const days=period==='All time' ? [...new Set(records.map(b=>b.date).filter(parseDate))] :
    Array.from({length:parseDate(today).getDate()},(_,index)=>today.slice(0,8)+String(index+1).padStart(2,'0'));
  const capacity=days.flatMap(date=>team.map(helper=>dayCapacity(helper,records,date)));
  const worked=capacity.reduce((sum,day)=>sum+day.occupied,0), total=capacity.reduce((sum,day)=>sum+day.total,0);
  return <CompanyPage>
    <CompanyChips options={['This month','All time']} value={period} onSelect={setPeriod} label={t("Analytics period")}/>
    {!records.length ? <CompanyEmpty title={t("No booking records in this period")} to="/company/bookings" action="View bookings"/> : <>
      <section className="company-form-card mint"><h2>{t("Booking performance")}</h2><dl>
        <div><dt>{t("Completed services")}</dt><dd>{t(metrics.completed)}</dd></div><div><dt>{t("Active commitments")}</dt><dd>{t(metrics.active)}</dd></div>
        <div><dt>{t("Accepted requests")}</dt><dd>{t(Math.round(metrics.accepted/records.length*100))}%</dd></div>
        <div><dt>{t("Cancellation rate")}</dt><dd>{t(Math.round(metrics.cancelled/records.length*100))}%</dd></div>
        <div><dt>{t("Average first response")}</dt><dd>{t(metrics.response==null?'Insufficient data':Math.round(metrics.response)+' min')}</dd></div>
        <div><dt>{t("Homeowner rating")}</dt><dd>{t(metrics.satisfaction==null?'No reviews':metrics.satisfaction.toFixed(1)+' / 5')}</dd></div>
        <div><dt>{t("Team utilization")}</dt><dd>{t(total?Math.round(100*worked/total)+'%':'Hours unavailable')}</dd></div>
      </dl><p>{t("Utilization is based on the team’s configured hours and recorded appointments.")}</p></section>
      <section className="company-form-card"><h2>{t("Service demand")}</h2>
        {[...demand].sort((a,b)=>b[1]-a[1]).map(([service,count])=><div key={service}><p>{t(service)} · {count}</p>
          <meter className="work-metric-bar" min="0" max={records.length} value={count} aria-label={t(service)}/></div>)}
      </section>
      <section className="company-form-card"><h2>{t("Recorded service payments")}</h2><dl>
        <div><dt>{t("Net recorded service value")}</dt><dd>{t(money(metrics.recorded))}</dd></div>
        <div><dt>{t("Open helper commitments")}</dt><dd>{t(money(metrics.expected))}</dd></div></dl>
        <p>{t("Payments and refunds here are records in this workspace.")}</p></section>
      <details className="company-form-card company-detail"><summary>{t("Included bookings")}</summary>
        {records.map(booking=><Link className="company-history-link" key={booking.id} to={linkFor(booking)}>{t(booking.service)}<small>{t(booking.date)} · {t(booking.status)}</small></Link>)}
      </details>
    </>}
  </CompanyPage>;
}

export function CompanyCommunications() {
  const app=useApp();
  const [kind,setKind]=useState('Homeowners');
  const channel=kind==='Homeowners'?'owner':'helper';
  const conversations=app.bookings.flatMap(booking=>{
    const conversation=companyChannel(booking,app.workflow,channel);
    return conversation?[{ booking, conversation }]:[];
  });
  const teamConversations = channel === 'helper' ? companyTeam(app.workflow)
    .map(member => teamChannel(app.workflow, member.id)).filter(Boolean) : [];
  return <CompanyPage>
    <CompanyChips label={t("Participants")} options={['Homeowners','Helpers']} value={kind} onSelect={setKind}/>
    {(teamConversations.length > 0 || conversations.length > 0) ? <div className="company-stack">
      {teamConversations.map(conversation => {
        const unread = unreadOperationalMessages(app.messages, app.chatMeta, 'company', conversation.key);
        return <Link className="company-reminder" key={conversation.key} to={conversation.to}>
          <span><strong>{t(conversation.label)}</strong><small>{t("Team conversation")}{t(unread ? ` · ${unread} unread` : '')}</small>
            <small>{t(app.messages[conversation.key]?.at(-1)?.text || 'Open conversation')}</small></span>
        </Link>;
      })}
      {conversations.map(({booking,conversation})=><Link
      className="company-reminder" key={conversation.key} to={companyMessagePath(booking,channel)}>
      <span><strong>{t(conversation.label)}</strong><small>{t(booking.service)} · {t(booking.date)}</small>
        <small>{t(app.messages[conversation.key]?.at(-1)?.text||'Open conversation')}</small></span>
    </Link>)}</div>:<CompanyEmpty title={t("No conversations in this view")} to="/company/bookings" action="View bookings"/>}
  </CompanyPage>;
}

export function CompanyIssues() {
  const app=useApp();
  const [view,setView]=useState('Open');
  const records=app.bookings.filter(booking=>view==='Open' ? bookingStage(booking)[0]==='Issues' :
    booking.issue && bookingStage(booking)[0]!=='Issues');
  const bookedIds=new Set(app.bookings.map(booking=>booking.id));
  const reports=(app.workflow.reports||[]).filter(report=>(report.companyId===companyId(app.workflow)||bookedIds.has(report.bookingId)) &&
    (view==='Open'?report.status==='Open':report.status!=='Open'));
  return <CompanyPage>
    <CompanyChips options={['Open','History']} value={view} onSelect={setView} label={t("Issue status")}/>
    {!records.length&&!reports.length&&<CompanyEmpty title={t(view==='Open'?'No booking issues to review':'No resolved issues')} to="/company/bookings" action="View bookings"/>}
    {records.map(booking=><section className="company-form-card" key={booking.id}>
      <CompanyPill tone={view==='Open'?'peach':'mint'}>{t(booking.status)}</CompanyPill>
      <h2>{t(booking.service)}</h2><p>{t([booking.owner,booking.helper].filter(Boolean).join(' · '))}</p>
      <p>{t(booking.issue)}</p>{booking.resolution&&<p>{t(booking.resolution)}</p>}<p>{t(bookingStage(booking)[1])}</p>
      {booking.refundAmount!=null&&<p>{t("Recorded refund · ")}{t(money(booking.refundAmount))}</p>}
      <CompanyAction secondary to={linkFor(booking)}>{t("Review booking")}</CompanyAction>
    </section>)}
    {reports.map(report=><section className="company-form-card" key={report.id}><h2>{t(report.category||'Support request')}</h2>
      <p>{t(report.text)}</p><p>{t(report.status)}</p>
      {bookedIds.has(report.bookingId)&&<CompanyAction secondary to={'/flow/bookings/'+encodeURIComponent(report.bookingId)}>{t("View related booking")}</CompanyAction>}
      {report.status==='Open'&&<CompanyAction secondary onClick={()=>app.setWorkflow(current=>({...current,reports:(current.reports||[]).map(item=>item.id===report.id&&item.status==='Open'?{...item,status:'Reviewed',updatedAt:new Date().toISOString()}:item)}))}>{t("Mark report reviewed")}</CompanyAction>}
    </section>)}
  </CompanyPage>;
}
