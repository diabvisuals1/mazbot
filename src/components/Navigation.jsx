import React from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import { useLocation, useNavigate } from "react-router-dom";
import { useApp } from "../context/ScreenContext.jsx";
import { t } from "../data/messages.js";
import HelperDashboardIcon from "./HelperDashboardIcon.jsx";
import LiquidPill from "../motion/LiquidPill.jsx";
import { useDockAction } from "../motion/dock.jsx";
import { companyNavigation, companyNavSelection, helperNavigation, helperNavSelection, ownerNavSelection } from "../data/roleAccess.js";
const items = [
  ["Home", "/", "1b54f.svg"],
  ["Store", "/store", "297a1.svg"],
  ["Monitoring", "/monitoring", "6f250.svg"],
  ["Schedule", "/schedule", "be0b9.svg"],
  ["Profile", "/account", "c94ae.svg"],
];
const ease = [0.22, 1, 0.36, 1];

function Tabs({ list, selected, cartCount, cartDescription, displayedCartCount, onSelect }) {
  const reduced = useReducedMotion();
  return list.map(([label, path, icon]) => (
    <motion.button
      type="button"
      key={label}
      data-nav={label}
      onClick={() => onSelect(path)}
      aria-label={label === "Store" && cartCount > 0 ? t(label) + ', ' + cartDescription : t(label)}
      aria-current={selected === label ? "page" : undefined}
      whileTap={reduced ? undefined : { scale: 0.88 }}
    >
      <span className={selected === label ? "nav-active" : "nav-inactive"}>
        {icon.endsWith('.svg') ? <img src={"/assets/" + icon} alt="" /> : <HelperDashboardIcon name={icon} />}
        {label === "Store" && cartCount > 0 && <motion.b key={cartCount} initial={reduced ? false : { scale: .5 }} animate={{ scale: 1 }} className="nav-cart-count" aria-hidden="true">{displayedCartCount}</motion.b>}
      </span>
    </motion.button>
  ));
}

function Action({ action }) {
  const reduced = useReducedMotion();
  const label = action.done ? t('Added') : action.label;
  return <>
    <div className="dock-meta"><small>{action.caption}</small><strong>{action.value}</strong></div>
    <motion.button type="button" className="dock-cta" disabled={action.disabled} onClick={action.press} whileTap={reduced ? undefined : { scale: .96 }}>
      <AnimatePresence initial={false}>
        <motion.span key={label} initial={{ opacity: 0, y: reduced ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -12 }} transition={{ duration: reduced ? 0 : .22, ease }}>
          {action.done && <svg className="dock-check" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <motion.path d="m5 12.5 4.5 4.5L19 7.5" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: .3, delay: .08, ease }} />
          </svg>}
          {label}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  </>;
}

function DockRow({ children, ...props }) {
  const present = useIsPresent();
  return <motion.div inert={!present} data-dock-present={present ? '' : undefined} {...props}>{children}</motion.div>;
}

// The dock is one object. On screens with a main action, its selection pill stretches into that button.
export default function Navigation({ arabic, onScrollTop }) {
  const app = useApp();
  const reduced = useReducedMotion();
  const action = useDockAction();
  const cartCount=app.cart.reduce((n,p)=>n+p.quantity,0);
  const displayedCartCount = arabic ? cartCount.toLocaleString('ar-EG') : cartCount;
  const cartDescription = arabic ? 'عدد المنتجات في السلة: ' + displayedCartCount : cartCount + ' items in cart';
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isHelper = app.workflow.role === 'helper';
  const isCompany = app.workflow.role === 'company';
  const selected = isCompany ? companyNavSelection(pathname) : isHelper ? helperNavSelection(pathname) : ownerNavSelection(pathname);
  const select = path => { if (path === pathname) onScrollTop?.(); else navigate(path); };
  const swap = {
    initial: { opacity: 0, y: reduced ? 0 : 16, scale: reduced ? 1 : .94 }, animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: reduced ? 0 : -16, scale: reduced ? 1 : .94 }, transition: { duration: reduced ? 0 : .24, ease },
  };
  return (
    <motion.nav className={"bottom-nav" + (action ? " bottom-nav--action" : "")} role={action ? "group" : undefined}
      aria-label={t(action ? 'Quick actions' : 'Main navigation')}
      initial={{ translate: reduced ? '0px 0px' : '0px 120px', opacity: reduced ? 0 : 1 }}
      animate={{ translate: '0px 0px', opacity: 1 }}
      exit={{ translate: reduced ? '0px 0px' : '0px 120px', opacity: reduced ? 0 : 1 }}
      transition={{ duration: reduced ? .1 : .36, ease }}>
      <LiquidPill selector={action ? '[data-dock-present] .dock-cta' : '[data-dock-present] [aria-current="page"] > span'}
        watch={(action ? 'action' : 'tab') + pathname + selected} color={action ? '#f6905b' : '#ffffff'} />
      <AnimatePresence initial={false}>
        <DockRow key={action ? 'action' : 'tabs'} className={action ? 'dock-row dock-row--action' : 'dock-row'} {...swap}>
          {action ? <Action action={action} /> : <Tabs list={isCompany ? companyNavigation : isHelper ? helperNavigation : items}
            {...{ selected, cartCount, cartDescription, displayedCartCount }} onSelect={select} />}
        </DockRow>
      </AnimatePresence>
    </motion.nav>
  );
}
