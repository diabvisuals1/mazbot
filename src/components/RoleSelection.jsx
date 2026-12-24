import { t } from "../data/messages.js";
import React, { useState } from 'react';
import {motion,useReducedMotion} from 'motion/react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {BrandIcon} from './BrandVisual.jsx';
import { rolePortraits } from '../data/rolePortraits.js';
import './role-identity.css';
const roles=[
 {id:'owner',title:'House Owner',text:'Find trusted help for your home.',image:'/assets/b713a.png',label:'A little help at home'},
 {id:'helper',title:'House Helper',text:'Put your skills to work.',image:'/assets/roles/helper-briefcase.webp',label:'Make a difference'},
 {id:'company',title:'Company',text:'Bring your team together.',image:'/assets/roles/company-building.webp',label:'Grow with MAZBOT'},
];
function RoleIdentity({ role, profile, onChoose }) {
 const navigate=useNavigate();
 const [gender,setGender]=useState(profile?.gender || '');
 const [avatar,setAvatar]=useState('');
 const choices=rolePortraits(role.id,gender);
 return <main className="role-selection role-identity">
  <div className="role-intro"><span>{t(role.title)}</span><h1>{t('Make it yours')}</h1><p>{t('Choose a gender and a profile picture.')}</p></div>
  <fieldset><legend>{t('Gender')}</legend><div className="role-gender-options">
   {['Female','Male'].map(option=><button type="button" key={option} aria-pressed={gender===option}
     onClick={()=>{setGender(option);setAvatar('');}}>{t(option)}</button>)}
  </div></fieldset>
  <fieldset><legend>{t('Profile picture')}</legend>
   <div className="role-portrait-options">
    {choices.map(portrait=><button type="button" key={portrait.id} aria-pressed={avatar===portrait.image}
     aria-label={t(portrait.label)} onClick={()=>setAvatar(portrait.image)}><img src={portrait.image} alt="" loading="lazy"/></button>)}
   </div>
  </fieldset>
  <button type="button" className="btn" onClick={()=>onChoose(role.id,{...(gender?{gender}:{}),...(avatar?{avatar}:{})})}>{t('Continue')}</button>
  <button type="button" className="btn secondary" onClick={()=>navigate('/roles',{replace:true})}>{t('Change role')}</button>
 </main>;
}

export default function RoleSelection({onChoose,profiles}){
 const reduced=useReducedMotion();
 const [params]=useSearchParams();
 const navigate=useNavigate();
 const selected=roles.find(role=>role.id===params.get('role'));
 if(selected)return <RoleIdentity key={selected.id} role={selected} profile={profiles[selected.id]} onChoose={onChoose}/>;
 return <main className="role-selection"><div className="role-intro"><span>{t("WELCOME TO MAZBOT")}</span><h1>{t("Your next chapter")}<br/>{t("starts here.")}</h1><p>{t("How would you like to join?")}</p></div><div className="role-options">{roles.map((role,i)=><motion.button key={role.id} type="button" className={'role-option role-option--'+role.id} onClick={()=>navigate('/roles?role='+role.id)} initial={reduced?false:{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{duration:.28,delay:i*.055}} whileTap={reduced?undefined:{scale:.98}}><span className="role-art"><img src={role.image} alt="" draggable="false"/></span><span className="role-copy"><span className="role-eyebrow">{t(role.label)}</span><strong>{t(role.title)}</strong><span className="role-description">{t(role.text)}</span></span><span className="role-arrow"><BrandIcon name="arrow"/></span></motion.button>)}</div></main>;
}
