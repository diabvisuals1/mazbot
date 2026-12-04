import {HelperCard} from '../components/HelperCard.jsx';
import {AssistantEntry} from './BookingForm.jsx';
import React from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {useApp} from '../context/ScreenContext.jsx';
import { publicHelperProfile } from '../data/helperDashboard.js';
import { useMatchingHelpers } from './CompareHelpers.jsx';
export default function HelpersList(){
 const app=useApp(),go=useNavigate();
 const list=useMatchingHelpers().map(publicHelperProfile);
 return <section className="helpers-live"><header><h2>{app.service==='Cleaning'?'Cleaners':app.service+' helpers'}</h2><span>{list.length} helpers</span><button onClick={()=>go('/helpers/filters')} aria-label="Filter helpers">Filters</button></header><AssistantEntry/>{list.length>1&&<Link className="professional-link" to="/helpers/compare">Compare matching helpers</Link>}<div className="helpers-live-list">{list.map(h=><HelperCard key={h.id} helper={h}/>)}</div>{!list.length&&<div className="helpers-live-empty"><h3>No helpers match these filters</h3><p>Adjust your filters to see more helpers.</p><button onClick={()=>go('/helpers/filters')}>Adjust filters</button></div>}</section>
}
