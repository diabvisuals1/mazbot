import { t } from "../data/messages.js";
import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import { companyHasBooking, companyId } from '../data/companyWorkspace.js';
import { registeredHelperId, getHelperSupportReports } from '../data/helperDashboard.js';
import { transitionBooking } from '../data/bookingState.js';
import { uid } from '../data/workflow.js';
import { Action, Card, Form, Select, Shell, Textarea } from './FlowControls.jsx';
import { CompanyContact, OfflineNotice } from './Workplace.jsx';

export default function SafetyCenter() {
  const app=useApp(), [params,setParams]=useSearchParams();
  const [feedback,setFeedback]=useState('');
  const {workflow}=app, role=workflow.role;
  const booking=app.bookings.find(item=>String(item.id)===params.get('booking'));
  const canReport=role!=='company' && ['Confirmed','Trial','Active'].includes(booking?.status);
  const ownReports=(workflow.reports||[]).filter(report=>{
    if(role==='company') return report.companyId===companyId(workflow)||app.bookings.some(item=>item.id===report.bookingId);
    if(role==='helper') return getHelperSupportReports([report],app.bookings,workflow.helper).length>0;
    return report.submittedBy==='owner' && (report.bookingId?app.bookings.some(item=>item.id===report.bookingId):
      !report.ownerId||report.ownerId===app.profile.id);
  });
  function submit({category,text}) {
    const note=text.trim();
    if(note.length<5) throw Error('Add at least five characters about the issue.');
    if (canReport && category!=='General question') {
      const updated=transitionBooking(booking,'issue',role,{issue:note,issueCategory:category});
      app.setBookings(before=>before.map(item=>item===booking?updated:item));
    }
    const report={id:uid(),text:note,category,status:'Open',submittedBy:role,bookingId:booking?.id,createdAt:new Date().toISOString(),
      ...(role==='helper'&&{helperId:workflow.helper.id||registeredHelperId}), ...(role==='owner'&&{ownerId:app.profile.id}),
      ...((role==='company'||(booking&&companyHasBooking(booking,workflow)))&&{companyId:booking?.companyId||companyId(workflow)})};
    app.setWorkflow(current=>({...current,reports:[...(current.reports||[]),report]}));
    setFeedback('Support request saved.');
  }
  async function share() {
    const text=[`MAZBOT booking ${String(booking.id).slice(0,8)}`,booking.service,booking.date,booking.time].filter(Boolean).join(' · ');
    try {
      if(navigator.share){await navigator.share({text});setFeedback('Booking summary shared.');}
      else {await navigator.clipboard.writeText(text);setFeedback('Booking summary copied.');}
    } catch(error) {if(error.name!=='AbortError')setFeedback('Sharing is unavailable on this device.');}
  }
  return <Shell title={t("Safety Center")}>
    <OfflineNotice/>
    <Card tone="mint"><h2>{t("Get support")}</h2>
      <p>{t("For immediate danger, move somewhere safe and contact local emergency services.")}</p>
      <Select label={t("Related booking")} value={booking?.id||''} onChange={event=>setParams(event.target.value?{booking:event.target.value}:{},{replace:true})}>
        <option value="">{t("General support")}</option>{app.bookings.map(item=><option key={item.id} value={item.id}>{t(item.service)} · {t(item.date)}</option>)}
      </Select>
      <Form key={booking?.id||'support'} label={t("Save support request")} submit={submit}>
        <Select label={t("Reason")} name="category"><option value="General question">{t("General question")}</option><option value="Service issue">{t("Service issue")}</option><option value="Unsafe situation">{t("Unsafe situation")}</option></Select>
        <Textarea label={t("What happened?")} name="text" minLength={5} maxLength={1200} required/>
      </Form>
    </Card>
    {booking&&<Card><h2>{t("Booking contacts")}</h2><CompanyContact booking={booking}/>
      <Action secondary onClick={share}>{t("Share booking summary")}</Action>
      <p>{t("The shared summary includes the service, date, time and reference. The address and conversation stay private.")}</p>
    </Card>}
    {feedback&&<p className="flow-note" role="status">{t(feedback)}</p>}
    <details className="flow-card"><summary>{t("Monitoring and privacy")}</summary><p>{t("MAZBOT does not track your live location during a service. Camera access belongs to the homeowner account. Booking conversations and support reports have separate access rules.")}</p></details>
    <section><h2 className="flow-section">{t("Your support requests")}</h2>
      {t(ownReports.length?[...ownReports].reverse().map(report=><Card key={report.id}><span className="flow-badge">{t(report.status)}</span>
        <h3>{t(report.category||'Support request')}</h3><p>{t(report.text)}</p></Card>):<p className="flow-note">{t("No support requests yet.")}</p>)}
    </section>
  </Shell>;
}
