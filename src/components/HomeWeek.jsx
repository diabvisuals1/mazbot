import React from 'react';
import {motion,useReducedMotion} from 'motion/react';
import {localDate} from '../data/workflow.js';
import './home-week.css';
export default function HomeWeek({selected,onSelect,bookings=[],startDate=new Date(),countForDate,selectionId='week-selected'}){
 const reduced=useReducedMotion();
 return <div className="home-week" aria-label="Your week">{Array.from({length:7},(_,i)=>{const date=new Date(startDate);date.setDate(date.getDate()+i);const key=localDate(date),count=countForDate?countForDate(key):bookings.filter(b=>b.date===key&&!['Cancelled','Declined','Ended','Refunded'].includes(b.status)).length;return <motion.button type="button" key={key} whileTap={reduced?undefined:{scale:.94}} aria-pressed={selected===key} aria-label={date.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})+', '+count+' bookings'} onClick={()=>onSelect(key)}>{selected===key&&<motion.span className="week-selected" layoutId={selectionId} transition={{type:'spring',stiffness:400,damping:32}}/>}<span>{date.toLocaleDateString('en-GB',{weekday:'short'})}</span><strong>{date.getDate()}</strong>{countForDate&&count>0&&<i className="week-booking-dot" aria-hidden="true"/>}</motion.button>})}</div>;
}
