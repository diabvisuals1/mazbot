import assert from 'node:assert/strict';
import test from 'node:test';
import { canStartService, transitionBooking } from '../src/data/bookingState.js';
import { appointmentFits, helperThreadKey } from '../src/data/helperDashboard.js';
import { bookingMetrics, bookingStage, dayCapacity } from '../src/data/operations.js';
import { companyChannel, operationalUpdates } from '../src/data/bookingMessages.js';

const date='2099-04-12';
const base={ id:'visit', date, time:'10:00', price:500, paid:500, status:'Confirmed',
  agreementVersion:2, companyId:'palm', helperId:'helper-a', helper:'Amal',
  owner:'Diab', requirements:{ hours:2, tasks:['Kitchen','Windows'] }, history:[] };
const helper={ id:'helper-a', name:'Amal', days:[0,1,2,3,4,5,6], workWindow:{start:'09:00',end:'18:00'}, travelBufferMinutes:30 };
const workflow={ role:'company',company:{id:'palm'},team:[helper],helper };
const at=time=>new Date(date+'T'+time);

test('service actions enforce the clock, checklist and owner approval',()=>{
  assert.equal(canStartService(base,at('09:59')),false);
  assert.throws(()=>transitionBooking(base,'start','helper',{},at('09:59')),/scheduled start/);
  const arrived=transitionBooking(base,'arrive','helper',{},at('10:00'));
  let booking=transitionBooking(arrived,'start','helper',{},at('10:01'));
  booking=transitionBooking(booking,'task','helper',{task:'Windows',done:true},at('10:15'));
  assert.throws(()=>transitionBooking(booking,'task','helper',{task:'Unrequested',done:true}),/task on this booking/);
  assert.deepEqual(booking.completedTasks,['Windows']);
  booking=transitionBooking(booking,'requestTime','helper',{minutes:30},at('10:15'));
  assert.throws(()=>transitionBooking(booking,'approveTime','company'),/not available/);
  assert.throws(()=>transitionBooking(booking,'requestTime','helper',{minutes:15}),/pending request/);
  booking=transitionBooking(booking,'approveTime','owner',{},at('10:17'));
  assert.equal(booking.requirements.hours,2.5);
  assert.equal(booking.price,500);
  assert.equal(booking.extensionRequest,null);
});

test('capacity counts partial days and per-helper overlaps and preserves commitments during leave',()=>{
  const slot=dayCapacity(helper,[base],date,at('10:30'));
  assert.deepEqual(slot.free.map(item=>item.start),[+at('12:30')]);
  assert.equal(slot.occupied,3*3_600_000);
  const other={...base,id:'other',time:'12:15'};
  assert.equal(dayCapacity(helper,[base,other],date).conflicts.length,1);
  assert.equal(appointmentFits({...other,status:'Requested'},other,[base],helper),false);
  const away={...helper,leavePeriods:[{start:date,end:date}]};
  assert.equal(dayCapacity(away,[base],date).kind,'unavailable');
  assert.equal(appointmentFits(base,base,[base],away),true);
  assert.equal(appointmentFits({...other,status:'Requested'},other,[],away),false);
});

test('operational messages and old private threads remain scoped after replacement',()=>{
  const ownerChannel=companyChannel(base,workflow,'owner');
  const helperChannel=companyChannel(base,{...workflow,role:'helper'},'helper');
  assert.equal(companyChannel(base,{...workflow,role:'helper'},'owner'),null);
  assert.equal(companyChannel(base,{...workflow,company:{id:'other'}},'owner'),null);
  const replaced={...base,helperId:'helper-b', replacementAssignment:true};
  assert.equal(companyChannel(replaced,{...workflow,role:'helper'},'helper'),null);
  assert.notEqual(helperThreadKey(replaced),helperThreadKey(base));
  const app={workflow,bookings:[base],messages:{[ownerChannel.key]:[{id:'message',sender:'owner'}]}};
  assert.equal(operationalUpdates(app).length,1);
  assert.equal(operationalUpdates({...app,chatMeta:{operationalRead:{company:{[ownerChannel.key]:'message'}}}}).length,0);
});

test('pipeline and analytics reflect stored status, events, and net recorded service amounts',()=>{
  assert.deepEqual(bookingStage({...base,status:'Requested',helperId:null,helper:''},at('09:00')),['Awaiting assignment','Company to assign a helper']);
  assert.equal(bookingStage({...base,status:'Changes proposed',proposalBy:'owner'},at('09:00'))[0],'Negotiation');
  const metrics=bookingMetrics([{...base,status:'Completed',equipmentTotal:100,refundAmount:25,review:{rating:4}}]);
  assert.equal(metrics.recorded,375);assert.equal(metrics.satisfaction,4);
  assert.equal(metrics.response,null);
});
