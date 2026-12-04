import { t } from "../data/messages.js";
import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import { LivingArt } from '../components/Experience.jsx';
import { BrandVisual, BrandIcon } from '../components/BrandVisual.jsx';

export const money = n => `EGP ${Number(n || 0).toLocaleString()}`;
export function Action({ children, to, secondary=false, ...props }) {
  const go=useNavigate(), reduced=useReducedMotion();
  return <motion.button whileTap={reduced?undefined:{scale:.97}} className={'flow-button'+(secondary?' secondary':'')} type="button" onClick={to?()=>go(to):undefined} {...props}>{to&&<BrandVisual className="flow-action-art" context={to}/>}<span className="flow-action-label">{React.Children.map(children, child=>typeof child==='string'?child.replace(/\s*\u2192\s*$/,''):child)}</span>{to&&<span className="flow-action-chevron"><BrandIcon name="chevron"/></span>}</motion.button>;
}
export function Input({ label, type='text', ...props }) { return <label className="flow-field"><span>{t(label)}</span><input key={props.name||label} type={type} {...props}/></label>; }
export function Select({ label, children, ...props }) { return <label className="flow-field"><span>{t(label)}</span><select {...props}>{children}</select></label>; }
export function Textarea({ label, ...props }) { return <label className="flow-field"><span>{t(label)}</span><textarea rows={3} {...props}/></label>; }
export function Card({ children, tone='' }) { return <section className={'flow-card '+tone}>{children}</section>; }
export function Empty({ text, to, action='Continue' }) { return <Card tone="empty"><BrandVisual context={text}/><h2>{t(text)}</h2>{to&&<Action to={to}>{t(action)}</Action>}</Card>; }
export function Form({ children, submit, label='Continue' }) {
  const [error,setError]=useState('');
  return <form onSubmit={e=>{e.preventDefault();setError('');try{submit(Object.fromEntries(new FormData(e.currentTarget)));}catch(err){setError(err.message);}}}>{children}{error&&<p role="alert" className="flow-error">{t(error)}</p>}<Action type="submit">{t(label)} <span aria-hidden="true" data-directional-icon>→</span></Action></form>;
}
export function Check({ children, ...props }) {return <label className="flow-check"><input type="checkbox" {...props}/><span>{children}</span></label>;}
export function Shell({ title, subtitle, children, image, back=true }) {
  const app=useApp();
  return <main className="flow-page"><header className="flow-header"><div className="flow-heading">{back&&<button aria-label={t("Go back")} onClick={()=>app.goBack()}><BrandIcon name="back"/></button>}<div><h1>{t(title)}</h1></div><Link className="flow-role-switch" to="/roles" aria-label={t("Switch role")}><img src="/assets/c94ae.svg" alt=""/></Link></div></header><div className="flow-content">{subtitle&&<p className="flow-intro">{t(subtitle)}</p>}{!React.Children.toArray(children).some(child=>child.type===Hero)&&<div className="flow-context-art"><BrandVisual context={title+' '+(subtitle||'')} src={image}/></div>}{children}</div></main>;
}
export function Hero({ title, text, image }) { return <section className="flow-hero"><div><h2>{t(title)}</h2><p>{t(text)}</p></div><LivingArt><BrandVisual src={image} context={title+' '+text}/></LivingArt></section>; }
