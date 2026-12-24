import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { useLocation, useNavigate } from "react-router-dom";
import { useApp } from "../context/ScreenContext.jsx";
import { t } from "../data/messages.js";
import HelperDashboardIcon from "./HelperDashboardIcon.jsx";
import { companyNavigation, companyNavSelection, helperNavigation, helperNavSelection } from "../data/roleAccess.js";
const items = [
  ["Home", "/", "1b54f.svg"],
  ["Store", "/store", "297a1.svg"],
  ["Monitoring", "/monitoring", "6f250.svg"],
  ["Schedule", "/schedule", "be0b9.svg"],
  ["Profile", "/account", "c94ae.svg"],
];
export default function Navigation({ arabic }) {
  const app = useApp();
  const reduced=useReducedMotion();
  const cartCount=app.cart.reduce((n,p)=>n+p.quantity,0);
  const displayedCartCount = arabic ? cartCount.toLocaleString('ar-EG') : cartCount;
  const cartDescription = arabic ? 'عدد المنتجات في السلة: ' + displayedCartCount : cartCount + ' items in cart';
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isHelper = app.workflow.role === 'helper';
  const isCompany = app.workflow.role === 'company';
  const selected = isCompany ? companyNavSelection(pathname) : isHelper ? helperNavSelection(pathname) : pathname.startsWith("/store")
    ? "Store"
    : pathname.startsWith("/monitoring") || pathname === '/flow/assistant' || pathname === '/flow/devices' || pathname.startsWith('/flow/device/')
      ? "Monitoring"
      : pathname === "/schedule" || pathname === "/flow/bookings"
        ? "Schedule"
        : pathname === "/account"
          ? "Profile"
          : "Home";
  return (
    <nav className="bottom-nav" aria-label={t('Main navigation')}>
      {(isCompany ? companyNavigation : isHelper ? helperNavigation : items).map(([label, path, icon]) => (
        <motion.button
          key={label}
          onClick={() => navigate(path)}
          aria-label={label === "Store" && cartCount > 0 ? t(label) + ', ' + cartDescription : t(label)}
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
            {icon.endsWith('.svg') ? <img src={"/assets/" + icon} alt="" /> : <HelperDashboardIcon name={icon} />}
            {label === "Store" && cartCount > 0 && <motion.b key={cartCount} initial={reduced ? false : { scale: .5 }} animate={{ scale: 1 }} className="nav-cart-count" aria-hidden="true">{displayedCartCount}</motion.b>}
          </span>
        </motion.button>
      ))}
    </nav>
  );
}
