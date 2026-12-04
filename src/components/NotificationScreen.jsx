import React from 'react';
import {motion,useReducedMotion} from 'motion/react';
import {useNavigate} from 'react-router-dom';
import {BrandVisual,BrandIcon} from './BrandVisual.jsx';
import {Button} from './Primitives.jsx';
import {getHelperBookings, getHelperUnread, helperBookingStatus, verificationState} from '../data/helperDashboard.js';
import {localDate} from '../data/workflow.js';

function helperUpdates(app, bookings) {
 const profile=app.workflow.helper;
 const status=verificationState(profile.verification);
 const verification=status==='Not submitted'?[]:[{key:'verification',title:status,detail:'Professional verification',to:'/helper/verification',visual:'verification',at:profile.verificationUpdatedAt||''}];
 const updates=bookings.flatMap(b=>{
  const bookingPath='/flow/bookings/'+b.id;
  const history=b.history||[];
  const last=history.at(-1);
  const name=b.owner||'House owner';
  const unread=getHelperUnread(app.messages,app.chatMeta,b);
  const title=helperBookingStatus(b)==='Requested'?'New booking request':helperBookingStatus(b);
  return [
   {key:'booking-'+b.id,title:b.service+' · '+title,detail:name+' · '+(b.date||'Booking update'),to:bookingPath,visual:'booking',at:last?.at||b.createdAt||''},
   ...(unread?[{key:'message-'+b.id,title:name,detail:unread+' unread '+(unread===1?'message':'messages'),to:'/chats/conversation',booking:b,visual:'chat',at:app.messages['booking:'+b.id]?.at(-1)?.at||last?.at||''}]:[]),
   ...(b.paidAt?[{key:'payment-'+b.id,title:'Payment recorded',detail:b.service,to:'/helper/earnings',visual:'payment',at:b.paidAt}]:[]),
   ...(b.review?[{key:'review-'+b.id,title:'New review',detail:name+' · '+b.service,to:'/helper/reviews',visual:'profile',at:last?.at||''}]:[]),
   ...(b.status==='Confirmed'&&b.date>=localDate()?[{key:'reminder-'+b.id,title:'Upcoming service',detail:b.service+' · '+b.date,to:bookingPath,visual:'booking',at:last?.at||''}]:[]),
  ];
 });
 return [...verification,...updates].sort((a,b)=>b.at.localeCompare(a.at));
}
export default function NotificationScreen({app,onClose}){
 const go=useNavigate(),reduced=useReducedMotion();
 const isHelper=app.workflow.role==='helper';
 const bookings=isHelper?getHelperBookings(app.bookings,app.workflow.helper):app.bookings;
 const orders=app.workflow.orders.slice(-4).reverse().map(o=>({key:'order-'+o.id,title:`Order ${o.status}`,detail:'Your store order has an update',to:'/orders/'+o.id,visual:'order'}));
 const items=isHelper?[...helperUpdates(app,bookings),...orders]:[...bookings.slice(-5).reverse().map(b=>({key:'booking-'+b.id,title:`${b.service} · ${b.status}`,detail:`${b.helper||app.person} · ${b.date||'Booking update'}`,to:'/flow/bookings/'+b.id,visual:'booking'})),...orders];
 return <motion.div className="notification-content" initial={reduced?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:reduced?0:.22,delay:reduced?0:.12}}>{items.length?<><p className="notification-section-title">Recent activity</p><div className="notification-list">{items.map(item=><button className="notification-item" key={item.key} onClick={()=>{if(item.booking)app.setWorkflow(old=>({...old,selectedBooking:item.booking.id}));onClose();go(item.to)}}><BrandVisual context={item.visual}/><span><strong>{item.title}</strong><small>{item.detail}</small></span><BrandIcon name="chevron"/></button>)}</div></>:<div className="notification-empty"><BrandVisual context="notifications"/><h2>You're all caught up</h2><p>New activity will show here.</p><Button secondary onClick={onClose}>Back to MAZBOT</Button></div>}</motion.div>;
}
