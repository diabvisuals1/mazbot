import React from 'react';
import {useNavigate} from 'react-router-dom';
import {useApp} from '../context/ScreenContext.jsx';
import {helperDirectory,serviceRate} from '../data/workflow.js';
import {displayLabel} from '../data/display-labels.js';
import { canDiscoverHelper, publicHelperProfile } from '../data/helperDashboard.js';
import {BrandVisual} from '../components/BrandVisual.jsx';
import HelperPortrait from '../components/HelperPortrait.jsx';
import {profilePortrait} from '../data/helperPortrait.js';
import '../styles/helper-profile.css';
export default function HelperProfile(){
 const app=useApp(),go=useNavigate(),saved=app.workflow.selectedHelper;
 const directoryProfile=helperDirectory.find(x=>x.id===saved?.id);
 const canonicalId=directoryProfile?.canonicalId || saved?.id;
 const record=app.workflow.team.find(x=>x.id===canonicalId) || helperDirectory.find(x=>x.id===canonicalId) || (!saved?.companyId && saved);
 const h=record&&canDiscoverHelper(record)?publicHelperProfile(record):null;
 if(!h)return <main className="helper-profile"><h2>Choose your helper</h2><p>Explore services to find the right person for your home.</p><button className="profile-book" onClick={()=>go('/services')}>Find a helper →</button></main>;
 const service=h.services.includes(app.service)?app.service:h.services[0];
 const rate=serviceRate(h,service);
 const reviews=[...app.workflow.reviews.filter(review=>review.helper===h.name),...app.bookings.filter(b=>b.helper===h.name&&b.review).map(b=>({...b.review,id:b.id}))];
 const photo=profilePortrait(h);
 function sync(){app.setPerson(h.name);app.setHelperImage(photo);app.setHelperPrice(rate.amount);app.setService(service)}
 function book(){sync();app.setWorkflow(w=>({...w,selectedHelper:h,selectedBooking:null,requirements:{...w.requirements,service,tasks:w.requirements.service===service?w.requirements.tasks:[]}}));go('/booking')}
 return <main className="helper-profile"><section className="profile-intro"><HelperPortrait className="profile-portrait" name={h.name} photo={photo} alt={h.name}/><div><span className="profile-eyebrow">YOUR HELPING HAND</span><h1>{h.name}</h1><p>{h.services.join(' · ')}</p><span className="profile-rating">★ {h.rating||'New'}</span></div><button className="profile-save" aria-label={'Save '+h.name} aria-pressed={app.saved.includes(h.id)} onClick={()=>app.setSaved(v=>v.includes(h.id)?v.filter(id=>id!==h.id):[...v,h.id])}>{app.saved.includes(h.id)?'♥':'♡'}</button><div className="profile-stats"><span><strong>{h.jobs??'—'}</strong>Jobs</span><span><strong>{h.experience??'—'}</strong>Years</span><span><strong>EGP {rate.amount}</strong>{rate.unit==='hour'?'Per hour':'Per day'}</span></div></section>
 <h2>Quick actions</h2><div className="profile-actions"><button onClick={book} disabled={h.active===false}><BrandVisual context="booking"/><span><strong>Book now</strong><small>Make it your kind of help</small></span></button><button onClick={()=>{sync();go('/chats/conversation')}}><BrandVisual context="chat"/><span><strong>Chat</strong><small>Talk about the details</small></span></button></div>
 <h2>A little about {h.name.split(' ')[0]}</h2><section className="profile-about"><p>{h.bio||`${h.name} offers ${h.services.join(', ').toLowerCase()} in ${h.location||'your area'}. Share your routine and requirements to agree the right fit before booking.`}</p></section>
 <h2>The details</h2><div className="profile-details"><details open><summary><BrandVisual context={service}/><span>Services<small>{h.services.join(' · ')}</small></span></summary><div className="profile-service-options">{h.services.map(s=><button key={s} aria-pressed={s===service} onClick={()=>app.setService(s)}>{s}</button>)}</div></details><details><summary><BrandVisual context="booking"/><span>Availability<small>Choose a day that suits your home</small></span></summary><p>{(h.days||[0,1,2,3,4,5,6]).map(d=>['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][d]).join(' · ')}</p><p>Exact times are confirmed with your helper.</p></details><details><summary><BrandVisual context="chat"/><span>Languages<small>{h.languages?.join(', ')||'Ask your helper'}</small></span></summary><p>{h.languages?.join(', ')||'Language preferences can be included in your booking request.'}</p></details><details><summary><BrandVisual context="location"/><span>Location<small>{h.location||'To be confirmed'}</small></span></summary><p>Pin your home on the booking map so your helper can confirm the service area.</p></details></div>
 <h2>Trust & reviews</h2><div className="profile-details"><details><summary><span className="profile-review-star">★</span><span>Customer reviews<small>{reviews.length?reviews.length+' reviews':'No written reviews yet'}</small></span></summary>{reviews.length?reviews.map((r,i)=><p key={r.id||i}>★ {r.rating} · {r.text}</p>):<p>Completed bookings will appear here when customers leave a review.</p>}</details><details><summary><BrandVisual context="verification"/><span>Background check<small>{displayLabel(h.verification)||'Verification not confirmed'}</small></span></summary><p>{h.verification==='Verified'?'Profile and documents verified.':'Document verification is pending.'}</p></details></div>
 <button className="profile-book" onClick={book} disabled={h.active===false}>{h.active===false?'Currently unavailable':'Request booking'} <span>→</span></button><p className="profile-book-note">You’ll add your needs and schedule before sending.</p></main>
}
