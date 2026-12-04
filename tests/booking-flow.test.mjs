import test from 'node:test';
import assert from 'node:assert/strict';
import { transitionBooking as step } from '../src/data/bookingState.js';
import { appointmentFits, getHelperBookings, getServiceEarnings, helperBookingGroup, matchesHelper } from '../src/data/helperDashboard.js';

const request=()=>({id:'request',status:'Requested',price:400,date:'2099-01-01',history:[]});
function confirmed(trialRequired=false){
 let b={...request(),trialRequired};
 for(const [event,role,data] of [['accept','helper'],['sign','owner'],['equipment','owner',{equipment:[],equipmentTotal:0}],['pay','owner',{paid:400}]])b=step(b,event,role,data);
 return b;
}
test('accepted request reaches completion, balance and review with an audit history',()=>{
 let b=confirmed();b=step(b,'start','helper');assert.equal(b.status,'Active');
 b=step(b,'complete','helper');b=step(b,'review','owner',{review:{rating:5,text:'Great work'}});
 assert.equal(b.status,'Reviewed');assert.equal(b.review.rating,5);assert.equal(b.history.length,7);
});
test('owner-approved changes become the actual booking terms',()=>{
 let b=step(request(),'propose','helper',{proposal:{price:500,date:'2099-01-02'}});
 b=step(b,'acceptChanges','owner');assert.equal(b.price,500);assert.equal(b.date,'2099-01-02');assert.equal(b.status,'Accepted');
});
test('declined requests and rejected changes close without entering agreement',()=>{
 assert.equal(step(request(),'decline','helper').status,'Declined');
 const proposed=step(request(),'propose','helper',{proposal:{price:500}});
 assert.equal(step(proposed,'rejectChanges','owner').status,'Request closed');
});
test('trial supports continue, replacement and end/refund branches',()=>{
 const trial=step(confirmed(true),'start','helper');assert.equal(trial.status,'Trial');
 assert.equal(step(trial,'continue','owner').status,'Active');
 assert.equal(step(trial,'replace','owner').status,'Replacement requested');
 let b=step(trial,'end','owner');b=step(b,'refund','owner');b=step(b,'settleRefund','company',{refundAmount:400});assert.equal(b.status,'Refunded');
});
test('company intervention supports all three resolution branches',()=>{
 const active=step(confirmed(),'start','helper');const issue=step(active,'issue','owner',{issue:'Service problem'});
 assert.equal(step(issue,'resolve','company').status,'Active');assert.equal(step(issue,'replace','company').status,'Replacement requested');assert.equal(step(issue,'end','company').status,'Ended');
});
test('invalid roles, skipped stages and duplicate payment are rejected',()=>{
 assert.throws(()=>step(request(),'accept','owner'));
 assert.throws(()=>step(request(),'pay','owner'));
 assert.throws(()=>step(confirmed(),'pay','owner'));
 assert.throws(()=>step(confirmed(),'complete','helper'));
 assert.throws(()=>step(request(),'unknown','company'));
});
test('transitions preserve the source record and append rather than overwrite history',()=>{
 const original=request();const accepted=step(original,'accept','company');
 assert.equal(original.status,'Requested');assert.equal(original.history.length,0);assert.equal(accepted.history.length,1);
});

test('the shared helper journey records both signatures, completion and service earnings', () => {
 const original={...request(),agreementVersion:2,helperId:'registered-helper',owner:'Kareem',helper:'Seif',time:'10:00',requirements:{hours:4}};
 const first=step(original,'propose','helper',{proposal:{date:'2099-01-02',time:'11:00',hours:3,price:500,terms:'Kitchen and floors'}});
 assert.throws(()=>step(first,'acceptChanges','helper'));
 const counter=step(first,'propose','owner',{proposal:{...first.proposal,price:475}});
 let booking=step(counter,'acceptChanges','helper');
 assert.equal(booking.price,475);
 assert.equal(booking.requirements.hours,3);
 assert.equal(booking.notes,'Kitchen and floors');
 booking=step(booking,'sign','helper');
 assert.equal(booking.status,'Accepted');
 assert.throws(()=>step(booking,'pay','owner'));
 assert.throws(()=>step(booking,'sign','company'));
 const revised=step(booking,'propose','owner',{proposal:{date:'2099-01-02',time:'12:00',hours:3,price:475}});
 assert.deepEqual(revised.agreementAccepted,{});
 booking=step(revised,'acceptChanges','helper');
 for(const [event,role,data] of [
  ['sign','owner'],['sign','helper'],['equipment','owner',{equipmentTotal:300}],
  ['pay','owner',{paid:775}],['start','helper'],['complete','helper'],
 ]) booking=step(booking,event,role,data,['start','complete'].includes(event)?new Date('2099-01-02T12:01'):undefined);
 assert.equal(booking.status,'Completion pending');
 assert.throws(()=>step(booking,'review','owner'));
 booking=step(booking,'confirmCompletion','owner');
 assert.equal(booking.status,'Completed');
 booking=step(booking,'review','owner',{review:{rating:5,text:'Great work'}});
 assert.equal(helperBookingGroup(booking),'Completed');
 assert.equal(getServiceEarnings(booking),475);
 assert.equal(getHelperBookings([booking,{...booking,helperId:'other',helper:'Someone else'}],{name:'Seif'}).length,1);
});

test('expired and cancelled requests and conflicting availability stay out of valid appointments', () => {
 const helper={name:'Seif',services:['Cleaning'],active:true,days:[0,1,2,3,4,5,6],unavailableDates:['2099-01-03'],workWindow:{start:'09:00',end:'17:00'},serviceRates:{Cleaning:{amount:120,unit:'hour'}}};
 const booking={...request(),agreementVersion:2,helper:'Seif',time:'10:00',requirements:{hours:4}};
 const other={...booking,id:'other',status:'Confirmed'};
 assert.throws(()=>step({...booking,date:'2000-01-01'},'accept','helper'),/expired/);
 assert.equal(helperBookingGroup(step(booking,'cancel','owner')),'Cancelled');
 assert.equal(appointmentFits(booking,booking,[other],helper),false);
 assert.equal(appointmentFits(booking,{...booking,date:'2099-01-03'},[],helper),false);
 assert.equal(appointmentFits(booking,{...booking,time:'14:00'},[],helper),false);
 assert.equal(appointmentFits(booking,{...booking,time:'13:00'},[],helper),true);
 assert.equal(matchesHelper(helper,{service:'Cleaning',hours:4,budget:500,date:'2099-01-02'}),true);
 assert.equal(matchesHelper(helper,{service:'Cleaning',hours:4,budget:400}),false);
 assert.equal(matchesHelper({...helper,active:false},{service:'Cleaning'}),false);
});
