import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { useLocation, useNavigate } from "react-router-dom";
import { useApp } from "../context/ScreenContext.jsx";
import HelperDashboardIcon from "./HelperDashboardIcon.jsx";
import { helperHomePath } from "../data/helperDashboard.js";
const items = [
  ["Home", "/", "1b54f.svg"],
  ["Store", "/store", "297a1.svg"],
  ["Monitoring", "/monitoring", "6f250.svg"],
  ["Schedule", "/schedule", "be0b9.svg"],
  ["Profile", "/account", "c94ae.svg"],
];
const helperItems = [
  ["Home", helperHomePath, "1b54f.svg"],
  ["Store", "/store", "297a1.svg"],
  ["Bookings", "/schedule", "be0b9.svg"],
  ["Messages", "/chats", "chat"],
  ["Earnings", "/helper/earnings", "6f250.svg"],
  ["Profile", "/account", "c94ae.svg"],
];
function helperSelection(pathname) {
  if (pathname.startsWith('/chats')) return 'Messages';
  if (pathname === '/schedule' || pathname.startsWith('/flow/bookings') || pathname === '/helper/requests') return 'Bookings';
  if (['/helper/earnings', '/helper/payments'].includes(pathname)) return 'Earnings';
  if (pathname === '/account' || ['/helper/profile', '/helper/experience', '/helper/documents', '/helper/verification', '/helper/rates', '/helper/reviews'].includes(pathname)) return 'Profile';
  return 'Home';
}
export default function Navigation() {
  const app = useApp();
  const reduced=useReducedMotion();
  const cartCount=app.cart.reduce((n,p)=>n+p.quantity,0);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  if (app.workflow.role === 'company') {
    const entries = [['Home','/company/dashboard','⌂'],['Helpers','/company/helpers','♧'],['Requests','/company/requests','▤'],['Services','/company/active','▦'],['Profile','/account','⇄']];
    return <nav className="persona-nav" aria-label="Main navigation">{entries.map(([label,path,icon])=><motion.button whileTap={reduced?undefined:{scale:.94}} key={path} aria-current={pathname===path?'page':undefined} onClick={()=>navigate(path)}>{pathname===path&&<motion.span layoutId="persona-nav" className="persona-highlight" transition={{type:"spring",stiffness:420,damping:34}}/>}<span><img src={"/assets/"+({Home:"1b54f.svg",Requests:"be0b9.svg",Jobs:"297a1.svg",Schedule:"be0b9.svg",Roles:"c94ae.svg",Profile:"c94ae.svg",Helpers:"c94ae.svg",Services:"6f250.svg"}[label])} alt=""/></span>{label}</motion.button>)}</nav>;
  }
  const isHelper = app.workflow.role === 'helper';
  const selected = pathname.startsWith("/store")
    ? "Store"
    : isHelper
      ? helperSelection(pathname)
    : pathname.startsWith("/monitoring") || pathname === '/flow/assistant' || pathname === '/flow/devices' || pathname.startsWith('/flow/device/')
      ? "Monitoring"
      : pathname === "/schedule"
        ? "Schedule"
        : pathname === "/account"
          ? "Profile"
          : "Home";
  return (
    <nav className={isHelper ? 'bottom-nav bottom-nav--helper' : 'bottom-nav'} aria-label="Main navigation">
      {(isHelper ? helperItems : items).map(([label, path, icon]) => (
        <motion.button
          key={label}
          onClick={() => navigate(path)}
          aria-current={selected === label ? "page" : undefined}
          whileTap={reduced?undefined:{ scale: 0.94 }}
        >
          <span className={selected === label ? "nav-active" : "nav-inactive"}>
            {selected === label && (
              <motion.span
                layoutId="nav-highlight"
                className="nav-highlight"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            {icon.endsWith('.svg') ? <img src={"/assets/" + icon} alt="" /> : <HelperDashboardIcon name={icon} size={20} />}
            <span>{label}</span>{label==="Store"&&cartCount>0&&<motion.b key={cartCount} initial={reduced?false:{scale:.5}} animate={{scale:1}} className="nav-cart-count" aria-label={cartCount+" items in cart"}>{cartCount}</motion.b>}
          </span>
        </motion.button>
      ))}
    </nav>
  );
}
