import React from 'react';
import {useNavigate} from 'react-router-dom';
import {useApp} from '../context/ScreenContext.jsx';
import {topHelpers} from '../data/workflow.js';
import HelperPortrait from './HelperPortrait.jsx';
import {profilePortrait} from '../data/helperPortrait.js';
import {canDiscoverHelper, publicHelperProfile} from '../data/helperDashboard.js';
import '../styles/helper-profile.css';
export function HelperCard({helper:h}){
 const app=useApp(),go=useNavigate();
 const photo=profilePortrait(h);
 function open(){const service=h.services.includes(app.service)?app.service:h.services[0];app.setPerson(h.name);app.setHelperImage(photo);app.setHelperPrice(h.price);app.setService(service);app.setWorkflow(w=>({...w,selectedHelper:h,selectedBooking:null}));go('/helpers/profile')}
 return <button className="helper-card" onClick={open} aria-label={'View '+h.name+' profile'}><HelperPortrait name={h.name} photo={photo}/><span className="helper-card-body"><span className="helper-card-heading"><strong>{h.name}</strong><small>{h.active===false?'Unavailable':'Available'}</small></span><span className="helper-card-services">{h.services.join(' · ')}</span><span className="helper-card-meta"><span className="helper-card-rating">★ {h.rating||'New'}</span><span>{h.location||'Location to confirm'}</span><span>{h.experience||0} yrs</span><b aria-hidden="true">›</b></span></span></button>
}
export function TopHelpers(){
 const {workflow}=useApp();
 const profiles=topHelpers.map(helper=>workflow.team.find(member=>member.id===helper.id)||helper).filter(canDiscoverHelper);
 return <div className="top-helper-cards" data-node-id="2051:2271">{profiles.map(helper=><HelperCard key={helper.id} helper={publicHelperProfile(helper)}/>)}</div>;
}
