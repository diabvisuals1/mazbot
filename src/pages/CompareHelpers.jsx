import React, { useState } from 'react';
import { useApp } from '../context/ScreenContext.jsx';
import { discoveryHelpers } from '../data/workflow.js';
import { canDiscoverHelper, matchesHelper, publicHelperProfile, serviceRate, verificationState } from '../data/helperDashboard.js';
import { HelperCard } from '../components/HelperCard.jsx';
import { Action, Card, Empty, Select, Shell, money } from './FlowControls.jsx';

export function useMatchingHelpers() {
  const app=useApp();
  return discoveryHelpers(app.workflow).filter(helper=>{
    const filters=app.filters;
    return matchesHelper(helper,filters) && (!filters.time || !filters.date ||
      app.checkAppointment({ helper:helper.name,helperId:helper.id },filters,helper));
  });
}

export default function CompareHelpers() {
  const app=useApp();
  const list=useMatchingHelpers().filter(canDiscoverHelper);
  const [first,setFirst]=useState('');
  const [second,setSecond]=useState('');
  const selected=[first,second].map((id,index)=>list.find(helper=>helper.id===id)||(index===0?list[0]:list.find(helper=>helper.id!==(first||list[0]?.id))));
  if(list.length<2)return <Shell title="Compare helpers"><Empty text="At least two matching helpers are needed to compare." action="View helpers" to="/helpers"/></Shell>;
  return <Shell title="Compare helpers">
    <Card><h2>Why these helpers are shown</h2><p>Results use the selected service, estimated cost, and any date or rating filters you set. A specific time is also checked against bookings and availability.</p></Card>
    <div className="helper-form-pair">{[['First helper',first,setFirst],['Second helper',second,setSecond]].map(([label,value,set],index)=>
      <Select key={label} label={label} value={value||selected[index]?.id} onChange={event=>set(event.target.value)}>
        {list.filter(helper=>helper.id!==selected[1-index]?.id).map(helper=><option key={helper.id} value={helper.id}>{helper.name}</option>)}
      </Select>
    )}</div>
    {selected.map(helper=>{
      const rate=serviceRate(helper,app.filters.service);
      return <Card key={helper.id}><HelperCard helper={publicHelperProfile(helper)}/><dl>
        <div><dt>Rate</dt><dd>{money(rate.amount)} / {rate.unit}</dd></div>
        <div><dt>Experience</dt><dd>{helper.experience??'Not recorded'}{helper.experience!=null?' years':''}</dd></div>
        <div><dt>Verification</dt><dd>{verificationState(helper.verification)}</dd></div>
        <div><dt>Service areas</dt><dd>{helper.serviceAreas?.join(', ')||helper.location||'Confirm with helper'}</dd></div>
      </dl></Card>;
    })}
    <Action secondary to="/helpers">Back to results</Action>
  </Shell>;
}
