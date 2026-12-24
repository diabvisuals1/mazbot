import { t } from "../data/messages.js";
﻿import React,{useEffect,useRef,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {useIsPresent} from 'motion/react';
import DockAction from '../motion/dock.jsx';
import {useApp} from '../context/ScreenContext.jsx';
import { storeProductLabel, storeProducts, storeProductsById, storeSections } from '../data/storeCatalog.js';
const details={
 'Monitoring Camera':{category:'Monitoring',tag:'A closer look at home',description:'A camera for your home monitoring setup. Explore the product image and add the quantity you need to your cart.',uses:['Home monitoring','Indoor spaces','Part of your home setup'],check:'Confirm resolution, connectivity, storage options and power requirements before purchasing.'},
 'Ramp':{category:'Accessibility equipment',tag:'Make everyday access easier',description:'A ramp for planning easier access around the home. Check the entrance and available space to find a suitable fit.',uses:['Home access','Mobility support','Entrance planning'],check:'Confirm dimensions, load capacity, material and suitability for your mobility equipment before purchasing.'},
 'Blood pressure monitor':{category:'Nursing',tag:'Care essentials for home',description:'A blood pressure monitor for your home care kit. Review the available product image and choose the quantity you need.',uses:['Home care kit','Personal care equipment','Nursing supplies'],check:'Confirm the model, cuff size, validation information and included accessories before purchasing. Follow the manufacturer’s instructions for use.'}
};
export default function ProductPage(){
 const app=useApp(),go=useNavigate(),present=useIsPresent();
 // While this screen leaves it keeps showing its own product, not the one being opened.
 const latest=useRef(null);
 if(present||!latest.current) latest.current={p:app.product,quantity:app.quantity};
 const {p,quantity}=latest.current;
 const [added,setAdded]=useState(0);
 useEffect(()=>{if(!added)return;const timer=setTimeout(()=>setAdded(0),1500);return()=>clearTimeout(timer)},[added]);
 const category = storeProductLabel(p) || 'Home essentials';
 const section = storeSections.get(p.category);
 const d = details[p.key] || {
   category,
   tag: section?.productLabel ?? 'A useful addition to your home',
   description: section?.description ?? 'Explore this item from the MAZBOT store.',
   uses: [category],
   check: 'Check the full product specifications before purchasing.',
 };
 const ids = [...storeProductsById].filter(([, item]) => item.key === p.key).map(([id]) => id);
 const saved = ids.some(id => app.saved.includes(id));
 const related = storeProducts.filter(item => item.key !== p.key && (
   p.group ? item.group === p.group : !item.group || item.name === 'Monitoring Camera'
 )).slice(0, 4);
 const unitPrice = t('EGP ' + p.price.toLocaleString('en-EG'));
 const total = t('EGP ' + (p.price * quantity).toLocaleString('en-EG'));
 const add=()=>{app.act({action:'cart-add'});setAdded(n=>n+1)};
 return <main className="product-page"><DockAction label={t('Add to cart')} caption={t('Item total')} value={total} done={added>0} onPress={add}/><section className="product-gallery" data-morph={'product:'+p.key}><button className="product-gallery-image" aria-label={t('Enlarge') + ' · ' + t(p.name)} onClick={()=>app.setModal('product-preview')}><img src={p.image} alt={t(p.name)}/><span>{t("Tap to explore ↗")}</span></button><button className="product-save" aria-label={t(saved?'Remove from saved products':'Save product')} aria-pressed={saved} onClick={()=>app.setSaved(old=>saved?old.filter(id=>!ids.includes(id)):[...old,ids[0]||p.key])}><svg width="21" height="21" viewBox="0 0 24 24" fill={saved?'#f6905b':'none'} stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg></button></section>
 <section className="product-intro"><span className="product-category-label">{t(d.category)}</span><h1>{t(p.name)}</h1><p>{t(d.tag)}</p><div className="product-price"><strong>{unitPrice}</strong><span>{t("per item")}</span></div></section>
 <section className="product-purchase"><div className="product-quantity-row"><div><h2>{t("Quantity")}</h2><small>{t("Choose how many you need")}</small></div><div className="product-quantity"><button aria-label={t("Decrease quantity")} disabled={quantity<=1} onClick={()=>app.setQuantity(q=>Math.max(1,q-1))}>−</button><output aria-live="polite">{t(quantity)}</output><button aria-label={t("Increase quantity")} disabled={quantity>=99} onClick={()=>app.setQuantity(q=>Math.min(99,q+1))}>+</button></div></div><button className="product-buy" onClick={()=>{add();go('/checkout')}}>{t("Buy now →")}</button></section>
 <section className="product-description"><h2>{t("About this product")}</h2><p>{t(d.description)}</p><div className="product-use-tags">{d.uses.map(use=><span key={use}>{t(use)}</span>)}</div></section>
 <div className="product-information"><details open><summary>{t("Product details")}</summary><dl><div><dt>{t("Category")}</dt><dd>{t(d.category)}</dd></div><div><dt>{t("Product")}</dt><dd>{t(p.name)}</dd></div><div><dt>{t("Unit price")}</dt><dd>{unitPrice}</dd></div></dl><p>{t(d.check)}</p></details><details><summary>{t("Delivery & payment")}</summary><p>{t("Add your delivery address at checkout, choose your payment method and review your order.")}</p></details><details><summary>{t("Returns & support")}</summary><p>{t("Need help with an item or a return? Contact support with your order details.")}</p><button onClick={()=>go('/flow/support')}>{t("Contact support →")}</button></details></div>
 {!!related.length&&<section className="product-related"><div><h2>{t('More for your home')}</h2><button onClick={()=>go(section?.path ?? '/store')}>{t('View all')}</button></div><div className="product-related-grid">{related.map(item=><button key={item.id} onClick={()=>app.act({action:'product',card:item.id})}><img data-morph={'product:'+item.key} src={item.image} alt="" loading="lazy"/><strong>{t(item.name)}</strong><span>{t('EGP ' + item.price.toLocaleString('en-EG'))}</span></button>)}</div></section>}
 </main>;
}
