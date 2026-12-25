import React from 'react';
import LiquidPill from '../motion/LiquidPill.jsx';
import {localDate} from '../data/workflow.js';
import {displayLocale} from '../data/language.js';
import './home-week.css';
export default function HomeWeek({selected,onSelect,bookings=[],startDate=new Date(),countForDate,locale=displayLocale(),dateOnly=false,maxBookingDots=1}){
 const arabic=locale==='ar-EG',last=new Date(startDate);
 last.setDate(last.getDate()+6);
 const inWeek=selected>=localDate(new Date(startDate))&&selected<=localDate(last);
 return <div className="home-week" role="group" aria-label={arabic?'مواعيد الأسبوع':'Your week'}>
  {inWeek&&<LiquidPill className="week-selected" selector='[aria-pressed="true"]' watch={selected+localDate(new Date(startDate))} color="#002027"/>}
  {Array.from({length:7},(_,index)=>{
   const date=new Date(startDate);
   date.setDate(date.getDate()+index);
   const key=localDate(date);
   const count=countForDate?countForDate(key):bookings.filter(b=>b.date===key&&!['Cancelled','Declined','Ended','Refunded'].includes(b.status)).length;
   const fullDate=date.toLocaleDateString(locale,{weekday:'long',day:'numeric',month:'long'});
   const weekday=date.toLocaleDateString(locale,{weekday:'short'});
   const label=dateOnly?fullDate:arabic?fullDate+'، عدد الحجوزات: '+count.toLocaleString(locale):fullDate+', '+count+' bookings';
   return <button type="button" key={key} aria-pressed={selected===key} aria-label={label} onClick={()=>onSelect(key)}>
    <span>{arabic ? weekday.replace(/^ال/, '') : weekday}</span>
    <strong>{date.getDate().toLocaleString(locale)}</strong>
    {countForDate&&count>0&&<span className="week-booking-dots" aria-hidden="true">
      {Array.from({length:Math.min(count,maxBookingDots)},(_,index)=><i key={index}/>)}
    </span>}
   </button>;
  })}
 </div>;
}
