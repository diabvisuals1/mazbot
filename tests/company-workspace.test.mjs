import assert from 'node:assert/strict';
import test from 'node:test';
import { transitionBooking } from '../src/data/bookingState.js';
import { companyBookings, companyTeam, assignCompanyHelper, getAssignableHelpers, helperWorkspace, persistHelperWorkspace } from '../src/data/companyWorkspace.js';
import { companyRegistrationSteps, newHelperDraft, registrationError, saveCompanyMember } from '../src/data/companyRegistration.js';
import { canDiscoverHelper, getHelperBookings, matchesHelper, publicHelperProfile } from '../src/data/helperDashboard.js';
import { getPersonaNotifications } from '../src/data/personaNotifications.js';
import { companyNavigation, companyNavSelection, isFocusedCompanyPath, roleRouteRedirect } from '../src/data/roleAccess.js';

const now = new Date('2031-06-10T08:00:00');
const date = '2031-06-10';
const approved = { id:'one', companyId:'company-a', name:'Nour', services:['Cleaning'], verification:'Verified', published:true,
  workWindow:{ start:'09:00',end:'17:00' }, availabilityType:'dates', availableDates:[date], serviceAreas:['Nasr City'],
  serviceRates:{Cleaning:{unit:'hour',amount:150}},active:true,companyDocuments:{idFront:{id:'private'}} };
const foreign = { ...approved, id:'foreign', name:'Unrelated helper', companyId:'company-b' };
const booking={ id:'request',companyId:'company-a',status:'Requested',date,time:'10:00',service:'Cleaning',owner:'Amr',ownerId:'amr',price:450,
  requirements:{hours:3},address:'Nasr City, Cairo',agreementVersion:2,history:[] };
const workflow={role:'company',onboarded:true,company:{id:'company-a',name:'Palm House'},helper:{name:'Seif'},team:[approved,foreign],reports:[]};
const location=path=>new URL(path,'https://mazbot.local');

test('Company routes and notifications use only the active team and its bookings',()=>{
  const unrelated={...booking,id:'unrelated',companyId:'company-b',helperId:foreign.id};
  assert.deepEqual(companyTeam(workflow),[approved]);
  assert.deepEqual(companyBookings([booking,unrelated],workflow),[booking]);
  assert.equal(roleRouteRedirect(location('/company/helpers/foreign/edit'),workflow,[booking,unrelated]),'/company/helpers');
  assert.equal(roleRouteRedirect(location('/flow/bookings/unrelated'),workflow,[booking,unrelated]),'/company/requests');
  assert.equal(roleRouteRedirect(location('/company/requests/request'),workflow,[booking,unrelated]),null);
  assert.equal(roleRouteRedirect(location('/company/helpers/new/documents'),{...workflow,role:'owner'},[]),'/');
  const notes=getPersonaNotifications({workflow,bookings:[booking,unrelated]},date);
  assert.deepEqual(notes.map(item=>item.to),['/company/requests/request']);
  assert.deepEqual(companyNavigation.map(([label])=>label),['Home','Helpers','Bookings','Requests','Profile']);
  assert.equal(companyNavSelection('/company/completion'),'Bookings');
  assert.equal(isFocusedCompanyPath('/company/helpers/new/documents'),true);
});

test('Registration checks each stage and preserves private files without publishing by default',()=>{
  const draft={...newHelperDraft('one'),name:'Nour Ahmed',location:'Nasr City',experience:'4',services:['Cleaning'],
    employmentType:'Part-time',livingArrangement:'Live-out',serviceTypes:['One-time'],availabilityType:'dates',availableDates:[date],
    serviceAreas:['Nasr City'],serviceRates:{Cleaning:{unit:'hour',amount:'150'}},companyDocuments:{idFront:{id:'front'},idBack:{id:'back'}}};
  assert.deepEqual(companyRegistrationSteps.map(([step])=>registrationError(step,draft,date)),['','','','','','']);
  assert.match(registrationError('pricing',{...draft,serviceRates:{Cleaning:{unit:'month',amount:150}}},date),/hourly or daily/);
  assert.match(registrationError('availability',{...draft,availableDates:[]},date),/upcoming date/);
  assert.match(registrationError('documents',{...draft,companyDocuments:{}},date),/both sides/);
  const member=saveCompanyMember(draft,null,'company-a',date);
  assert.equal(member.verification,'Pending review');
  assert.equal(canDiscoverHelper(member),false);
  const visible=publicHelperProfile({...member,published:true,verification:'Verified',phone:'01234567890'});
  assert.equal(visible.phone,undefined);
  assert.equal(visible.companyDocuments,undefined);
  assert.equal(matchesHelper(visible,{service:'Cleaning',date,hours:3,budget:450}),true);
  assert.equal(matchesHelper(visible,{service:'Cleaning',date,hours:3,budget:449}),false);
  assert.equal(matchesHelper(visible,{service:'Cleaning',date:'2031-06-11',hours:3,budget:450}),false);
  const replaced=saveCompanyMember({...draft,companyDocuments:{...draft.companyDocuments,idBack:{id:'replacement'}}},visible,'company-a',date);
  assert.equal(replaced.published,false);
});

test('Assignment uses the same booking and checks service area, timing and overlapping work',()=>{
  assert.deepEqual(getAssignableHelpers(workflow,booking,[booking],now),[approved]);
  assert.equal(getAssignableHelpers(workflow,{...booking,address:'Maadi'},[booking],now).length,0);
  assert.equal(getAssignableHelpers(workflow,{...booking,time:'16:00'},[booking],now).length,0);
  assert.equal(getAssignableHelpers(workflow,booking,[{...booking,id:'busy',helperId:approved.id,status:'Confirmed'}],now).length,0);
  assert.equal(getAssignableHelpers(workflow,booking,[{...booking,id:'busy',helperId:foreign.id,status:'Confirmed'}],now).length,1);
  const assigned=assignCompanyHelper(workflow,booking,approved.id,[booking],now);
  assert.equal(assigned.id,booking.id);
  assert.equal(assigned.status,'Requested');
  assert.equal(assigned.history[0].event,'assign');
  assert.equal(assigned.price,booking.price);
  assert.deepEqual(getHelperBookings([assigned],approved),[assigned]);
  assert.throws(()=>assignCompanyHelper(workflow,assigned,approved.id,[assigned],now),/already assigned/);
});

test('Replacement retains payment and needs consent from both parties to confirm',()=>{
  const original={...booking,status:'Replacement requested',helperId:'former',helper:'Former',paid:450,agreementAccepted:{owner:'old',helper:'old'}};
  const assigned=assignCompanyHelper(workflow,original,approved.id,[original],now);
  assert.equal(assigned.status,'Accepted');
  assert.equal(assigned.paid,450);
  assert.deepEqual(assigned.agreementAccepted,{});
  assert.throws(()=>transitionBooking(assigned,'sign','company'),/must accept/);
  const signed=transitionBooking(transitionBooking(assigned,'sign','helper'),'sign','owner');
  assert.equal(signed.status,'Confirmed');
  assert.equal(signed.paid,450);
});

test('Helper preview is isolated from the main helper and company documents',()=>{
  const source={...workflow,role:'helper',helperPreviewId:approved.id};
  const preview=helperWorkspace(source);
  assert.equal(preview.helper.name,approved.name);
  assert.equal(preview.helper.companyDocuments,undefined);
  const changed=persistHelperWorkspace(source,{...preview,helper:{...preview.helper,available:false}});
  assert.equal(changed.helper.name,'Seif');
  assert.equal(changed.team[0].active,false);
  assert.deepEqual(changed.team[0].companyDocuments,approved.companyDocuments);
});
