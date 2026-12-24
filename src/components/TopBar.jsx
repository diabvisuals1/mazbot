import TopbarCart,{CartIcon} from './TopbarCart.jsx';
import React,{useRef} from 'react';
import {AnimatePresence,motion,useReducedMotion} from 'motion/react';
import {useLocation,useNavigate} from 'react-router-dom';
import {useApp} from '../context/ScreenContext.jsx';
import NotificationScreen from './NotificationScreen.jsx';
import HelperPortrait from './HelperPortrait.jsx';
import HelperAvailability from './HelperAvailability.jsx';
import { t } from '../data/messages.js';
import { profilePortrait } from '../data/helperPortrait.js';
import { getHelperConversation, helperHomePath } from '../data/helperDashboard.js';
import { isFocusedCompanyPath } from '../data/roleAccess.js';
import { companyChannel, teamChannelForPath } from '../data/bookingMessages.js';
import { earningsPath, isWithdrawalPath, withdrawalPath } from '../data/helperEarnings.js';

const helperTitles = {
 '/schedule':'Bookings', '/flow/bookings':'Bookings', '/account':'Helper Profile', '/chats':'Messages',
 '/flow/support':'Support', '/helper/experience':'Experience & Qualifications',
 '/helper/documents':'Upload Documents', '/helper/verification':'Verification Status', '/helper/rates':'Rates & Availability',
 '/helper/earnings':'Earnings', '/helper/payments':'Earnings', '/helper/reviews':'Ratings & Reviews', '/helper/passport':'Skill Passport',
};
const bookingTitles = {Accepted:'Service Agreement','Agreement signed':'Booking Status','Summary ready':'Booking Status',Confirmed:'Active Service',Trial:'Active Service',Active:'Active Service','Completion pending':'Active Service',Completed:'Service Completed',Reviewed:'Service Completed'};

// Swaps an icon or avatar in place, so the button itself never jumps.
function IconSwap({id,children}){
 const reduced=useReducedMotion(),away=reduced?{opacity:0}:{opacity:0,scale:.6};
 return <AnimatePresence initial={false}><motion.span key={id} className="topbar-swap" initial={away} animate={{opacity:1,scale:1}} exit={away} transition={reduced?{duration:0}:{type:'spring',visualDuration:.28,bounce:.2}}>{children}</motion.span></AnimatePresence>;
}

export default function TopBar({arabic}){
 const app=useApp(),go=useNavigate(),{pathname,search}=useLocation(),reduced=useReducedMotion();
 const isStore=app.workflow.role==='owner'&&pathname.startsWith('/store');
 const cartOpen=isStore&&app.modal==='cart-sheet',open=cartOpen||(pathname!=='/roles'&&app.modal==='notifications');
 const lastPanel=useRef('notifications');
 if(open) lastPanel.current=cartOpen?'cart':'notifications';
 const account=app.workflow.role==='owner'?app.profile:app.workflow[app.workflow.role];
 const isHelper = app.workflow.role === 'helper';
 const isCompany = app.workflow.role === 'company';
 const isCompanyHome = isCompany && pathname === '/company/dashboard';
 const focusedCompany = isCompany && isFocusedCompanyPath(pathname);
 const isHelperHome = isHelper && pathname === helperHomePath;
 const showHelperGreeting = isHelperHome && !open;
 const defaultCompanyAvatar = isCompanyHome && !account.avatar;
 const greetingName = isHelperHome || isCompanyHome
   ? account.name?.trim().split(/\s+/)[0] || (isHelperHome ? 'Seif' : 'Company')
   : app.profile.name;
 const activeConversationBooking=isHelper&&pathname==='/chats/conversation' ? getHelperConversation(app.bookings,account,search) : null;
 const conversationPerson=isHelper?(activeConversationBooking?.ownerId != null && String(activeConversationBooking.ownerId) === String(app.profile.id) ? app.profile.name : activeConversationBooking?.owner) || 'Homeowner':app.person;
 const teamConversation = teamChannelForPath(app.workflow, pathname);
 const bookingConversation = isHelper && pathname.startsWith('/flow/message/') ? companyChannel(
   app.bookings.find(item => String(item.id) === pathname.split('/').at(-1)), app.workflow, new URLSearchParams(search).get('channel')) : null;
 const messagePartner = teamConversation || bookingConversation;
 const messagesBack = isHelper && (activeConversationBooking || messagePartner) ? '/chats' : teamConversation ? '/company/messages' : undefined;
 const cartCount=app.cart.reduce((sum,p)=>sum+p.quantity,0);
 const titles={'/flow/requirements':'Find your match','/booking':'Booking request','/helpers':'Find A Helper','/helpers/filters':'Find A Helper','/services':'Find A Helper','/store':'Store','/store/monitoring':'Monitoring Equipment','/store/mobility':'Mobility aids','/store/cleaning':'Cleaning supplies','/store/nursing':'Nursing supplies','/schedule':'Schedule','/flow/bookings':'Schedule','/account':'Profile','/helpers/profile':'Helper Profile','/chats':'Chats','/monitoring':'Monitoring','/monitoring/tracking':'Monitoring','/monitoring/cameras':'Your cameras','/flow/devices':'Your cameras','/flow/assistant':'Mazbot AI'};
 const home=['/','/helper/home','/company/dashboard'].includes(pathname);
 const isBooking=pathname.startsWith('/flow/bookings/');
 const booking=isBooking&&app.bookings.find(item=>String(item.id)===pathname.split('/').at(-1));
 const focusedTitle=pathname.startsWith('/helper/service/')?'Service Workspace':pathname.startsWith('/flow/message/')?'Booking Conversation':
   pathname==='/flow/support'?'Safety Center':pathname==='/helpers/compare'?'Compare Helpers':null;
 const routeTitle=focusedTitle||(isHelper&&helperTitles[pathname])||titles[pathname]||pathname.split('/').filter(Boolean).at(-1)?.replaceAll('-',' ');
 const companyTitles = {'/company/helpers':'My Helpers','/company/requests':'Booking Requests','/company/bookings':'Bookings','/company/active':'Active Services','/company/completion':'Service History','/company/profile':'Company Profile','/company/verification':'Company Verification','/account':'Company Profile',
   '/company/capacity':'Team Capacity','/company/analytics':'Performance','/company/messages':'Company Messages','/company/issues':'Issue Management'};
 const companyTitle = companyTitles[pathname] || (pathname.startsWith('/company/helpers/new') ? 'Add New Helper' : pathname.endsWith('/edit') ? 'Edit Helper' : pathname.endsWith('/verification') ? 'Helper Verification' : pathname.startsWith('/company/helpers/') ? 'Helper Details' : pathname.startsWith('/company/requests/') ? 'Request Details' : null);
 const withdrawal = isHelper && isWithdrawalPath(pathname);
 const receipt = withdrawal && pathname !== withdrawalPath;
 const title=open?(cartOpen?'Your cart':'Notifications'):withdrawal?(receipt?'Withdrawal receipt':'Withdraw'):messagePartner?messagePartner.label:home?'Hello, '+greetingName:pathname==='/chats/conversation'?conversationPerson:pathname==='/chats/all'?(isHelper?'Messages':'Chats'):isBooking?(bookingTitles[booking?.status]||'Booking Details'):pathname.startsWith('/flow/device/')?(app.workflow.devices.find(d=>d.id===pathname.split('/').at(-1))?.name||'Your cameras'):(isCompany&&companyTitle)||routeTitle;
 const subtitle=open?(cartOpen?cartCount+' items':'Your latest updates'):isCompany&&pathname==='/company/helpers'?'Manage your team and their availability.':focusedCompany?null:withdrawal?'Demo withdrawal':pathname==='/flow/assistant'?'A little clarity. A lot of care.':pathname==='/chats/conversation'||messagePartner?'Private conversation':new Date().toLocaleDateString(arabic?'ar-EG':'en-GB',{day:'numeric',month:arabic?'long':'short'});
 const dismiss=()=>app.setModal(null);
 const notificationButton=<button className="top-notification-toggle" aria-label={arabic?'الإشعارات':'Notifications'} aria-expanded={open} onClick={()=>open?dismiss():app.setModal('notifications')}><img className={isHelperHome?'helper-home-bell':'top-bell'} src={isHelperHome?'/assets/helper-home/final/notifications.svg':'/assets/top-notifications.svg'} alt=""/></button>;
 const actionButton=pathname==='/roles'||focusedCompany?null:isStore?<button className="topbar-cart-toggle" aria-label={t('Cart')+', '+cartCount} aria-expanded={cartOpen} onClick={()=>cartOpen?dismiss():app.setModal('cart-sheet')}><CartIcon/>{cartCount>0&&<span className="topbar-cart-badge">{cartCount}</span>}</button>:pathname==='/account'&&!isCompany?<button aria-label={t(isHelper?'Open messages':'Open chats')} onClick={()=>{dismiss();go('/chats')}}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-8 8H5l-3 2v-10a9 9 0 0 1 18 0Z"/><path d="M7 9h8M7 13h5"/></svg></button>:notificationButton;
 if(app.cameraPreview) return <header className="shared-topbar shared-topbar-preview">
  <div className="shared-topbar-row"><button aria-label={t('Go back')} onClick={()=>app.goBack('/monitoring/cameras')}><img src="/assets/top-back.svg" alt=""/></button><div><h1>{t(app.cameraPreview.name)}</h1></div><span className="topbar-spacer" aria-hidden="true"/></div>
 </header>;
 return <header className={'shared-topbar'+(open?' notifications-open':'')+(isHelperHome?' shared-topbar--helper-home':'')} style={{height:open?'100%':'var(--phone-topbar-height, 129px)',borderBottomLeftRadius:open?0:35,borderBottomRightRadius:open?0:35,transition:reduced?'none':'height 420ms cubic-bezier(.4,0,.2,1), border-radius 420ms cubic-bezier(.4,0,.2,1)'}}>
  <div className={'shared-topbar-row'+(showHelperGreeting?' helper-home-greeting':'')+(arabic?' owner-home-arabic-header':'')}>
   <button aria-label={t(open?(cartOpen?'Close cart':'Close notifications'):app.chatListExpanded?'Collapse chat list':home?'Open profile':'Go back')} onClick={()=>open?dismiss():app.chatListExpanded?app.setChatListExpanded(false):home?go('/account'):receipt?go(earningsPath,{replace:true}):app.goBack(withdrawal?earningsPath:messagesBack)}>
    <IconSwap id={open?'close':home?'avatar':'back'}>{showHelperGreeting
      ? <HelperPortrait data-morph="me" photo={profilePortrait(account)} name={account.name} className="top-account-avatar" />
      : <img data-morph={!open&&home?'me':undefined} className={!open&&home?'top-account-avatar'+(isCompanyHome?' company-home-avatar':'')+(defaultCompanyAvatar?' company-avatar-fallback':''):undefined} src={open||!home?'/assets/top-back.svg':account.avatar||(isCompany?'/assets/roles-company.svg':'/assets/home-avatar.svg')} alt=""/>}</IconSwap>
   </button>
   <div className="topbar-title"><AnimatePresence initial={false}><motion.div key={title} initial={{opacity:0,y:reduced?0:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:reduced?0:-10}} transition={{duration:reduced?0:.24,ease:[.22,1,.36,1]}}>
    <h1>{arabic && home && !open ? <>أهلاً، <bdi>{t(greetingName)}</bdi></> : t(title)}</h1>
    {subtitle&&<p>{showHelperGreeting ? t('Today') + ' ' + subtitle : t(subtitle)}</p>}
   </motion.div></AnimatePresence></div>
   {actionButton || <span className="topbar-spacer" aria-hidden="true"/>}
  </div>
  {showHelperGreeting && <div className="helper-home-availability"><HelperAvailability workflow={app.workflow} setWorkflow={app.setWorkflow} /></div>}
  <div className="topbar-panel" inert={!open} aria-hidden={!open}>{isStore&&lastPanel.current==='cart'?<TopbarCart app={app} onClose={dismiss}/>:<NotificationScreen app={app} onClose={dismiss}/>}</div>
 </header>;
}
