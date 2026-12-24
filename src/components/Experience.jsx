import { localDigits, t } from "../data/messages.js";
import React, {useEffect, useRef, useState} from 'react';
import {animate, useReducedMotion} from 'motion/react';
import {useLocation} from 'react-router-dom';

const spring={type:'spring',stiffness:360,damping:26};
export function AnimatedNumber({value,prefix='',className=''}){
 const reduced=useReducedMotion(),previous=useRef(value),[display,setDisplay]=useState(value);
 useEffect(()=>{if(reduced){setDisplay(value);previous.current=value;return;}const animation=animate(previous.current,value,{duration:.32,onUpdate:v=>setDisplay(Math.round(v))});previous.current=value;return()=>animation.stop();},[value,reduced]);
 const amount=number=>{const text=number.toLocaleString('en-EG');return prefix?t(prefix+text):localDigits(text)};
 return <span className={'animated-number '+className} aria-label={amount(value)}>{amount(display)}</span>;
}

// Artwork preserves the design. Feedback belongs to the control or state change.
export function LivingArt({children,className='',style,group=false}){
 return <div className={'living-art '+className} style={{...style,pointerEvents:group?'none':undefined}}>{children}</div>;
}

export default function Experience(){
 const {pathname}=useLocation(),reduced=useReducedMotion();
 useEffect(()=>{
  const device=document.querySelector('.device');if(!device)return;
  const selector='[data-interactive],.hp button,.flow-service-grid button,.flow-role,.stepper button,.text-button,.auth-page a,.auth-page button,.chips button';
  const active=new Map();let origin=null;
  const down=e=>{if(reduced)return;const el=e.target.closest(selector);if(!el||el.disabled)return;origin={x:e.clientX,y:e.clientY};el.dataset.pressFeedback='true';active.get(el)?.stop();active.set(el,animate(el,{'--press-scale':.965},{duration:.09}));};
  const release=()=>{active.forEach((control,el)=>{control.stop();animate(el,{'--press-scale':1},spring)});active.clear();};
  const move=e=>{if(origin&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>10){release();origin=null;}};
  device.addEventListener('pointermove',move);device.addEventListener('scroll',release,true);
  device.addEventListener('pointerdown',down);window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
  return()=>{device.removeEventListener('pointermove',move);device.removeEventListener('scroll',release,true);device.removeEventListener('pointerdown',down);window.removeEventListener('pointerup',release);window.removeEventListener('pointercancel',release);active.forEach((a,el)=>{a.stop();el.style.removeProperty('--press-scale');});};
 },[pathname,reduced]);
 return null;
}
