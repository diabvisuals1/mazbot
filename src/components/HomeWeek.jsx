import React from 'react';
import {motion,useReducedMotion} from 'motion/react';
import {localDate} from '../data/workflow.js';
import {displayLocale} from '../data/language.js';
import './home-week.css';
export default function HomeWeek({selected,onSelect,bookings=[],startDate=new Date(),countForDate,selectionId='week-selected',locale=displayLocale(),dateOnly=false}){
 const reduced=useReducedMotion();
 const arabic=locale==='ar-EG';
 return <div className="home-week" role="group" aria-label={arabic?'مواعيد الأسبوع':'Your week'}>
  {Array.from({length:7},(_,index)=>{
   const date=new Date(startDate);
   date.setDate(date.getDate()+index);
   const key=localDate(date);
   const count=countForDate?countForDate(key):bookings.filter(b=>b.date===key&&!['Cancelled','Declined','Ended','Refunded'].includes(b.status)).length;
   const fullDate=date.toLocaleDateString(locale,{weekday:'long',day:'numeric',month:'long'});
   const weekday=date.toLocaleDateString(locale,{weekday:'short'});
   const label=dateOnly?fullDate:arabic?fullDate+'، عدد الحجوزات: '+count.toLocaleString(locale):fullDate+', '+count+' bookings';
   return <motion.button type="button" key={key} whileTap={reduced?undefined:{scale:.94}} aria-pressed={selected===key} aria-label={label} onClick={()=>onSelect(key)}>
    {selected===key&&<motion.span className="week-selected" layoutId={selectionId} transition={{type:'spring',stiffness:400,damping:32}}/>}
    <span>{arabic ? weekday.replace(/^ال/, '') : weekday}</span>
    <strong>{date.getDate().toLocaleString(locale)}</strong>
    {countForDate&&count>0&&<i className="week-booking-dot" aria-hidden="true"/>}
   </motion.button>;
  })}
 </div>;
}
