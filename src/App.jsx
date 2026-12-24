import { matchesLocalized, t } from "./data/messages.js";
import React from "react";
import {
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  useRef,
  useSyncExternalStore,
  lazy,
  Suspense,
} from "react";
import {
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { ScreenContext } from "./context/ScreenContext.jsx";
import {ImageExplorer} from "./components/ImageExplorer.jsx";
import Experience, { AnimatedNumber } from "./components/Experience.jsx";
import PageSkeleton from "./components/PageSkeleton.jsx";
import LaunchScreen from "./components/LaunchScreen.jsx";
import TopBar from "./components/TopBar.jsx";
import PhoneStatusBar from "./components/PhoneStatusBar.jsx";
import ChatExpandedSheet from "./components/ChatExpandedSheet.jsx";
import Navigation from "./components/Navigation.jsx";
import Dialog from "./components/Dialog.jsx";
import LanguageSheet from "./components/LanguageSheet.jsx";
import FilterSheet from "./components/FilterSheet.jsx";
import FloatingAssistant from './components/FloatingAssistant.jsx';
import { Button } from "./components/Primitives.jsx";
import {
  Booking,
  Schedule,
  Account,
  Conversation,
  Cart,
} from "./pages/JourneyPages.jsx";
import config from "./data/controls.json";
import catalog from "./data/catalog.json";
import { cameraOfferId, storeProducts, storeProductsById } from './data/storeCatalog.js';
const AccountProfile = lazy(() => import('./pages/AccountProfile.jsx'));
const AuthPages = lazy(() => import("./pages/AuthPages.jsx"));
const FlowPages = lazy(() => import("./pages/FlowPages.jsx"));
const HelperHome = lazy(() => import("./pages/HelperHome.jsx"));
const HelperInbox = lazy(() => import("./pages/HelperInbox.jsx"));
const HelperEarnings = lazy(() => import('./pages/HelperEarnings.jsx'));
import { initialWorkflow, helperDirectory, matchesHelper, uid } from "./data/workflow.js";
import { bookingHelperPortrait, isSameHelperName, profilePortrait } from "./data/helperPortrait.js";
import { getCameraPreview } from './data/camera-route.js';
import { getOwnerBookings, updateOwnerProfile } from './data/ownerBookings.js';
import { usesHandsetLayout } from './data/handsetLayout.js';
import { companyBookings, helperWorkspace, persistHelperWorkspace } from './data/companyWorkspace.js';
import { teamMessagePattern } from './data/bookingMessages.js';
import { earningsPath, isWithdrawalPath, withdrawalPath } from './data/helperEarnings.js';
import { isFocusedCompanyPath } from './data/roleAccess.js';
import { appointmentFits, getHelperBookings, helperHomePath } from './data/helperDashboard.js';
import { authPaths, canShowModal, roleHomes, roleRouteRedirect } from './data/roleAccess.js';
import { getLanguage, subscribeLanguage } from './data/language.js';
import './styles/owner-home-arabic.css';
const Home = lazy(() => import("./pages/Screen2051_1878.jsx"));
const Services = lazy(() => import("./pages/Screen2051_2267.jsx"));
const Helpers = lazy(() => import("./pages/HelpersList.jsx"));
const Profile = lazy(() => import("./pages/HelperProfile.jsx"));
const Chats = lazy(() => import("./pages/Screen2051_2475.jsx"));
const AllChats = lazy(() => import("./pages/Screen2051_2607.jsx"));
const StoreCategories = lazy(() => import('./pages/StoreCategories.jsx'));
const Store = lazy(() => import("./pages/StorePage.jsx"));
const Product = lazy(() => import("./pages/ProductPage.jsx"));
const Monitoring = lazy(() => import("./pages/MonitoringPage.jsx"));
const AssistantChat = lazy(() => import("./pages/AssistantChat.jsx"));
const Tracking = lazy(() => import('./pages/TrackingPage.jsx'));
const Cameras = lazy(() => import("./pages/CamerasPage.jsx"));
function usePersistent(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("mazbot:" + key)) ?? initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("mazbot:" + key, JSON.stringify(value));
    } catch {}
  }, [key, value]);
  return [value, setValue];
}
const screens = [
  ["/", "2051:1878", 994, Home],
  ["/services", "2051:2267", 1110, Services],
  ["/helpers", "2051:1435", 1403, Helpers],
  ["/helpers/profile", "2051:1778", 1099, Profile],
  ["/chats", "2051:2475", 812, Chats],
  ["/chats/all", "2051:2607", 900, AllChats],
  ["/store", "2051:2752", 1254, Store],
  ["/store/product", "2051:3241", 1254, Product],
];
const fixedArtboards = new Set(['2051:1878','2051:2267','2051:2475','2051:2607']);
const defaultProduct = storeProductsById.get(cameraOfferId);
export default function App({ launchVariant }) {
  const location = useLocation();
  const [launching, setLaunching] = useState(launchVariant != null);
  const finishLaunch = useCallback(() => setLaunching(false), []);
  const [savedWorkflow, setSavedWorkflow] = usePersistent("workflow", initialWorkflow);
  const workflow = helperWorkspace(savedWorkflow);
  const setWorkflow = useCallback(update => setSavedWorkflow(current => {
    const effective = helperWorkspace(current);
    const next = typeof update === 'function' ? update(effective) : update;
    return persistHelperWorkspace(current, next);
  }), [setSavedWorkflow]);
  const [bookings, setBookings] = usePersistent("bookings", []);
  const [savedProfile, setSavedProfile] = usePersistent("profile", { name: "Diab" });
  const [ownerId] = useState(uid);
  const profile = savedProfile.id == null ? { ...savedProfile, id: ownerId } : savedProfile;
  useEffect(() => {
    if (savedProfile.id == null) setSavedProfile(current => updateOwnerProfile(current, current, ownerId));
  }, [savedProfile.id, ownerId, setSavedProfile]);
  const setProfile = useCallback(update => {
    setSavedProfile(current => updateOwnerProfile(current, update, ownerId));
  }, [ownerId, setSavedProfile]);
  const visibleBookings = workflow.role === "owner" ? getOwnerBookings(bookings, profile)
    : workflow.role === 'company' ? companyBookings(bookings, workflow) : getHelperBookings(bookings, workflow.helper);
  const bookingId = location.pathname.match(/^\/flow\/(?:bookings|message)\/([^/]+)\/?$/)?.[1];
  const redirect = roleRouteRedirect(location, workflow, visibleBookings) ||
    (workflow.role === "owner" && bookingId && !visibleBookings.some(booking => String(booking.id) === bookingId) ? "/schedule" : null);

  if (redirect) return <Navigate to={redirect} replace />;
  return <Workspace key={workflow.role} workflow={workflow} setWorkflow={setWorkflow}
    bookings={visibleBookings} setBookings={setBookings} profile={profile} setProfile={setProfile}
    checkAppointment={(booking, terms, helper) => appointmentFits(booking, terms, bookings, helper)}
    launchVariant={launchVariant} launching={launching} finishLaunch={finishLaunch} />;
}

const sharedActions = new Set(["navigate", "back", "issue"]);

function Workspace({ workflow, setWorkflow, bookings, setBookings, profile, setProfile, checkAppointment, launchVariant, launching, finishLaunch }) {
  const navigate = useNavigate(), location = useLocation(), reduced = useReducedMotion();
  const language = useSyncExternalStore(subscribeLanguage, getLanguage);
  const [handset] = useState(usesHandsetLayout);
  const isOwner = workflow.role === "owner";
  const isHelper = workflow.role === "helper";
  const roleHome = roleHomes[workflow.role];
  const scroll = useRef(null);
  const deviceRef = useRef(null);
  const visitedScreens = useRef([location.pathname + location.search]);
  useLayoutEffect(() => {
    const path = location.pathname + location.search;
    const stack = visitedScreens.current;
    if (stack.at(-1) !== path) {
      if (location.state?.switchBookingThread && stack.at(-1)?.startsWith('/chats/conversation?')) stack.pop();
      stack.push(path);
    }
  }, [location.pathname, location.search, location.state]);
  function goBack(fallback = roleHome) {
    if (modal) { setModal(null); return; }
    if (chatListExpanded) { setChatListExpanded(false); return; }
    const stack = visitedScreens.current;
    stack.pop();
    while (stack.length > 0) {
      const target = new URL(stack.at(-1), 'https://mazbot.local');
      if (!roleRouteRedirect(target, workflow, bookings)) break;
      stack.pop();
    }
    const scheduleReturn = location.state?.scheduleReturn;
    const target = typeof scheduleReturn === 'string' && /^\/schedule(?:\?|$)/.test(scheduleReturn) ? scheduleReturn : fallback;
    const fallbackLocation = new URL(target, 'https://mazbot.local');
    navigate(stack.at(-1) || roleRouteRedirect(fallbackLocation, workflow, bookings) || target, {replace:true});
  }
  function logout() {
    setWorkflow(current => ({ ...current, authenticated: false, verified: false, onboarded: false, authIntent: null }));
    visitedScreens.current = ['/start'];
    setModal(null);
    setChatListExpanded(false);
    setChatTransition(false);
    setQuery('');
    setToast('');
    navigate('/start', { replace: true });
  }
  useLayoutEffect(() => {
    const host = scroll.current;
    if (!host) return;
    let frame;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        host.querySelectorAll('.screen-canvas').forEach(canvas => {
          const content = canvas.firstElementChild;
          if (!content) return;
          const children = [...content.children].filter(el => getComputedStyle(el).display !== 'none');
          const positioned = children.filter(el => getComputedStyle(el).position === 'absolute');
          if (positioned.length > 2) {
            const bottom = Math.max(0, ...children.map(el => el.offsetTop + el.offsetHeight));
            if (bottom) canvas.style.setProperty('--content-height', `${bottom}px`);
          } else {
            canvas.style.setProperty('--content-height', 'auto');
          }
        });
      });
    };
    const observer = new MutationObserver(measure);
    observer.observe(host, {childList:true, subtree:true});
    host.addEventListener('load', measure, true);
    measure();
    return () => {observer.disconnect();cancelAnimationFrame(frame);host.removeEventListener('load', measure, true);};
  }, [location.pathname]);
  const [query, setQuery] = useState("");
  const [requestedModal, setModal] = useState(null);
  const modal = canShowModal(workflow.role, requestedModal, location.pathname) ? requestedModal : null;
  const [chatTransition, setChatTransition] = useState(false);
  const [chatMeta, setChatMeta] = usePersistent("chat-meta", {
    unread: { "Souad Ibrahim": 2, "Fatma El-Sayed": 1 },
    favorites: ["Souad Ibrahim", "Amal Mostafa"],
  });
  const [chatListExpanded, setChatListExpanded] = useState(false);
  const [helperInboxView, setHelperInboxView] = useState({ tab: 'all', query: '' });
  useLayoutEffect(() => {
    if (!chatListExpanded) return;
    const device = scroll.current?.parentElement;
    if (device) device.scrollTop = 0;
  }, [chatListExpanded]);
  useLayoutEffect(() => {
    const device = deviceRef.current;
    if (!device) return;
    const updateScale = () => {
      const frame = device.parentElement;
      if (handset) {
        const scale = Math.min(480, scroll.current?.clientWidth || device.clientWidth) / 375;
        if (!scale) return;
        const styles = getComputedStyle(frame);
        const safeTop = parseFloat(styles.getPropertyValue('--safe-top')) || 0;
        const safeBottom = parseFloat(styles.getPropertyValue('--safe-bottom')) || 0;
        const availableHeight = device.clientHeight - safeTop - safeBottom;
        frame.style.setProperty('--handset-artboard-scale', String(scale));
        frame.style.setProperty('--handset-design-height', `${availableHeight / scale}px`);
        frame.style.setProperty('--handset-launch-scale', String(Math.min(scale, availableHeight / 650)));
      } else {
        const scale = Math.min(1, (window.innerWidth - 16) / 435, (window.innerHeight - 16) / 872);
        frame.style.setProperty('--phone-scale', String(Math.max(.1, scale)));
      }
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(device);
    if (handset && scroll.current) observer.observe(scroll.current);
    window.addEventListener("resize", updateScale);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, [handset]);
  const [toast, setToast] = useState("");
  const [saved, setSaved] = usePersistent("favorites", []);
  const cameraPreview = isOwner ? getCameraPreview(location, workflow.devices) : null;
  const [cart, setCart] = usePersistent("cart", []);
  const [bookingDraft, setBookingDraft] = usePersistent("booking-draft", null);
  const [messages, setMessages] = usePersistent("messages", {});
  const [day, setDay] = usePersistent("day", 25);
  const [service, setService] = usePersistent("service", "Cleaning");
  const [filters, setFilters] = usePersistent("filters", {
    service: "Cleaning",
    budget: 600,
    rating: 0,
    date: "",
  });
  const [person, setPerson] = usePersistent("person", "Amal Mostafa");
  const [helperImage, setHelperImage] = usePersistent(
    "helper-image",
    "/assets/b2a63.png",
  );
  const [helperPrice, setHelperPrice] = usePersistent("helper-price", 475);
  const [selectedProduct, setProduct] = usePersistent("product", defaultProduct);
  const productId = location.pathname === '/store/product' ? new URLSearchParams(location.search).get('item') : null;
  const product = storeProductsById.get(productId || selectedProduct.id)
    ?? storeProducts.find(item => item.key === selectedProduct.key)
    ?? defaultProduct;
  const [quantity, setQuantity] = useState(1);
  const [addons, setAddons] = useState([]);
  useEffect(() => {
    setQuantity(1);
    setAddons([]);
  }, [productId]);
  const [category, setCategory] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  const [onlineOnly, setOnlineOnly] = useState(false);
  useEffect(() => {
    setQuery(isOwner ? location.state?.search || "" : "");
    const openStoreFilters = isOwner && location.pathname.startsWith("/store") && location.state?.openFilters;
    setModal(openStoreFilters ? "store-filters" : null);
    scroll.current?.scrollTo({ top: 0 });
  }, [location.pathname, isOwner, isHelper]);
  useEffect(() => {
    document.title =
      "MAZBOT · " +
      t(location.pathname.startsWith("/chats")
        ? isHelper ? "Messages" : "Chats"
        : [earningsPath, '/helper/payments'].includes(location.pathname) ? 'Earnings'
        : isWithdrawalPath(location.pathname) ? 'Withdrawal'
        : location.pathname === '/flow/assistant' ? 'Mazbot AI'
        : location.pathname === '/monitoring' ? 'Monitoring'
        : location.pathname === '/monitoring/tracking' ? 'Service tracking'
        : location.pathname === '/monitoring/cameras' || location.pathname === '/flow/devices' || location.pathname.startsWith('/flow/device/') ? 'Your cameras'
        : screens
            .find((s) => s[0] === location.pathname)?.[0]
            .split("/")
            .filter(Boolean)
            .at(-1) || "Your home, organized");
  }, [location.pathname, isHelper, language.code]);
  useEffect(() => {
    if (!location.state?.chatTransition) {
      setChatTransition(false);
      return;
    }
    const timer = setTimeout(() => setChatTransition(false), 760);
    return () => clearTimeout(timer);
  }, [location.key]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2800);
    return () => clearTimeout(timer);
  }, [toast]);
  const closeModal = useCallback(() => setModal(null), []);
  function addCart(item, q = 1) {
    setCart((old) => {
      const found = old.find((p) => p.key === item.key);
      return found
        ? old.map((p) =>
            p.key === item.key ? { ...p, ...item, quantity: p.quantity + q } : p,
          )
        : [...old, { ...item, quantity: q }];
    });
    setToast(t(item.name) + ' · ' + t('Added to cart'));
  }
  function updateCart(key, delta) {
    setCart((old) =>
      old
        .map((p) =>
          p.key === key ? { ...p, quantity: p.quantity + delta } : p,
        )
        .filter((p) => p.quantity > 0),
    );
  }
  function act(c, id) {
    const companyChat = workflow.role === 'company' && c.action === 'chat' && c.label !== 'Ask AI';
    if (!isOwner && !companyChat && !sharedActions.has(c.action)) return;
    switch (c.action) {
      case "navigate":
        if (c.path && !roleRouteRedirect(new URL(c.path, 'https://mazbot.local'), workflow, bookings)) navigate(c.path);
        break;
      case "back":
        goBack();
        break;
      case "save":
        setSaved((old) =>
          old.includes(c.key)
            ? old.filter((x) => x !== c.key)
            : [...old, c.key],
        );
        break;
      case "day":
        setDay(c.day);
        break;
      case "service":
        setService(c.category);
        setFilters({service:c.category,budget:10000,rating:0,date:""});
        navigate(location.pathname === "/services" ? "/helpers" : "/flow/requirements");
        break;
      case "category":
        setCategory(c.category);
        navigate(
          c.category === "Mobility aids"
            ? "/store/mobility"
            : c.category === "Nursing supplies"
              ? "/store/nursing"
              : c.category === "Cleaning supplies"
                ? "/store/cleaning"
                : "/store/monitoring",
        );
        break;
      case "helper": {
        const h = catalog.helpers[c.card] || helperDirectory.find(h=>h.name===c.person);
        const name = h?.name || c.person || "Amal Mostafa";
        const fallback = {
          id: `figma-${name.toLowerCase().replaceAll(" ", "-")}`,
          name,
          services: [service],
          price: 475,
          rating: 4.8,
          experience: 5,
          jobs: 42,
          location: "Cairo",
          days: [0, 1, 2, 3, 4],
        };
        const selected = helperDirectory.find(x=>isSameHelperName(x.name,name)) || { ...fallback, ...h };
        setPerson(name);
        setHelperImage(profilePortrait(selected));
        setHelperPrice(selected.price || 475);
        setWorkflow(old=>({...old,selectedBooking:null,selectedHelper:selected}));
        navigate("/helpers/profile");
        break;
      }
      case "product": {
        const p = storeProductsById.get(c.card) || defaultProduct;
        setProduct(p);
        setQuantity(1);
        setAddons([]);
        navigate("/store/product?item=" + encodeURIComponent(p.id));
        break;
      }
      case "store-add": {
        const p = storeProductsById.get(c.card);
        if (p) addCart(p);
        break;
      }
      case "buy": {
        const p = storeProductsById.get(c.card) || defaultProduct;
        addCart(p);
        navigate("/cart");
        break;
      }
      case "cart-add":
        addCart({ ...product, addons }, quantity);
        break;
      case "cart":
        navigate("/cart");
        break;
      case "quantity-up":
        setQuantity((v) => Math.min(v + 1, 99));
        break;
      case "quantity-down":
        setQuantity((v) => Math.max(v - 1, 1));
        break;
      case "chat":
        if (c.label === "Ask AI") { navigate("/flow/assistant"); break; }
        if (c.person) {
          const personName = helperDirectory.find((helper) => helper.name.toLowerCase() === c.person.toLowerCase())?.name || c.person;
          const relatedBooking = c.bookingId != null
            ? bookings.find(booking => String(booking.id) === String(c.bookingId) && booking.helper?.toLowerCase() === personName.toLowerCase())
            : [...bookings].reverse().find((booking) => booking.helper?.toLowerCase() === personName.toLowerCase());
          setPerson(personName);
          setHelperImage(bookingHelperPortrait(relatedBooking || { helper:personName }, workflow, helperDirectory));
          setWorkflow((current) => ({ ...current, selectedBooking: relatedBooking?.id || null }));
          setChatMeta((current) => ({ ...current, unread: { ...(current.unread || {}), [personName]: 0 } }));
        }
        if (["/chats", "/chats/all"].includes(location.pathname)) {
          setChatTransition(true);
          setChatListExpanded(false);
          navigate("/chats/conversation", { state: { chatTransition: "up" } });
        } else navigate("/chats/conversation");
        break;
      case "offline":
        setToast("Bedroom camera is offline. Check its power and connection.");
        break;
      case "camera":
        navigate("/flow/device/" + (c.label?.toLowerCase().includes("kitchen") ? "kitchen" : c.label?.toLowerCase().includes("entrance") ? "entrance" : "living"));
        break;
      case "issue":
        navigate("/flow/support");
        break;
      case "reset-filters":
        setFilters({service:"Cleaning",budget:600,rating:0,date:""});
        break;
      default:
        setModal(c.action);
    }
  }
  const app = {
    language,
    checkAppointment,
    goBack,
    logout,
    cameraPreview,
    workflow,
    setWorkflow,
    act,
    query,
    setQuery,
    modal,
    setModal,
    chatMeta,
    setChatMeta,
    chatListExpanded,
    setChatListExpanded,
    saved: isOwner ? saved : [],
    setSaved,
    cart: isOwner ? cart : [],
    setCart,
    updateCart,
    bookings,
    setBookings,
    bookingDraft,
    setBookingDraft,
    profile,
    setProfile,
    messages,
    setMessages,
    person,
    setPerson,
    helperImage,
    setHelperImage,
    helperPrice,
    setHelperPrice,
    product,
    setProduct,
    quantity,
    setQuantity,
    addons,
    setAddons,
    day,
    service,
    setService,
    filters,
    setFilters,
    setToast,
    category,
    savedOnly,
    setSavedOnly,
    onlineOnly,
    setOnlineOnly,
  };
  const active = screens.find((s) => s[0] === location.pathname);
  const arabic = language.code === 'ar';
  const isHelperInbox = isHelper && ["/chats", "/chats/all"].includes(location.pathname);
  const focusedMessages = teamMessagePattern.test(location.pathname) || (isHelper &&
    (location.pathname === '/chats/conversation' || location.pathname.startsWith('/flow/message/')));
  const isFilters = location.pathname === "/helpers/filters";
  const isHelperJourney = ["/services", "/helpers", "/helpers/filters", "/helpers/profile"].includes(location.pathname);
  const isMonitoringJourney = location.pathname.startsWith('/monitoring') || location.pathname === '/flow/assistant' || location.pathname === '/flow/devices' || location.pathname.startsWith('/flow/device/');
  const routeLocation = isFilters ? { ...location, pathname: "/helpers" } : location;
  const routeViewKey = location.pathname === "/helpers/filters"
    ? "/helpers"
    : location.pathname.startsWith("/onboarding")
      ? "onboarding"
      : location.pathname;
  const canSearch =
    (location.pathname.startsWith("/store") && location.pathname !== "/store" && location.pathname !== "/store/product") ||
    location.pathname === "/chats" ||
    location.pathname === "/chats/all";
  return (
    <ScreenContext.Provider value={app}>
      <div className={handset ? 'phone-frame phone-frame--handset' : 'phone-frame'}>
      <div ref={deviceRef} className={"device "+(!authPaths.includes(location.pathname)?"with-topbar":"")+(workflow.role==="helper"?' device--helper':'')+(cameraPreview?' is-room-preview':'')+(launching?' is-launching':'')} >
        {!authPaths.includes(location.pathname) && <TopBar arabic={arabic} />}
        <div className="app-scroll" ref={scroll} inert={isFilters || !!modal || chatListExpanded}>
          <AnimatePresence key={isMonitoringJourney ? routeViewKey : 'app-routes'} mode={chatTransition ? "sync" : "wait"} custom={chatTransition ? "chat-up" : null}>
            <motion.div
              key={routeViewKey}
              className="route-view"
              custom={location.state?.chatTransition ? "chat-enter" : null}
              variants={{
                initial: direction => reduced ? { opacity: 1, y: 0 } : direction === "chat-enter" ? { opacity: 1, y: "100%" } : { opacity: 0, y: 10 },
                animate: { opacity: 1, y: 0, transition: { duration: reduced ? 0 : isHelperJourney ? 0.27 : 0.34, ease: [0.22, 1, 0.36, 1] } },
                exit: direction => reduced ? { opacity: 1, y: 0 } : direction === "chat-up" ? { opacity: 1, y: "-24%", transition: { duration: 0.3, ease: [0.4, 0, 1, 1] } } : { opacity: 0, y: 0, transition: { duration: isHelperJourney ? 0.15 : 0.09, ease: [0.4, 0, 1, 1] } },
              }}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <Suspense
                fallback={<PageSkeleton path={location.pathname} />}
              >
                <div className="route-content"><Routes location={routeLocation}>
                  {screens.map(([path, id, height, Component]) => (
                    <Route
                      key={path}
                      path={path}
                      element={
                        path === '/' && arabic ? <Component arabic /> :
                        isHelper && ["/chats", "/chats/all"].includes(path) ?
                          <HelperInbox view={helperInboxView} onViewChange={setHelperInboxView} /> : <div
                          className={fixedArtboards.has(id) ? 'screen-canvas screen-canvas--artboard' : 'screen-canvas'}
                          data-screen={id}
                          style={{ height }}
                        >
                          <Component />
                          {canSearch && (
                            <input
                              className="design-search"
                              style={{
                                top:
                                  path === "/chats"
                                    ? 354
                                    : path === "/chats/all"
                                      ? 163
                                      : 153,
                              }}
                              aria-label={t("Search")}
                              placeholder={t("Search")}
                              type="search"
                              enterKeyHint="search"
                              onKeyDown={e=>{if(e.key==="Enter"&&path==="/store/product")navigate("/store",{state:{search:query}})}}
                              value={query}
                              onChange={(e) => setQuery(e.target.value)}
                            />
                          )}
                          {path!=="/store"&&path!=="/store/product"&&<Enhancements screen={id} />}
                          {path!=="/store"&&path!=="/store/product"&&<ResultsState screen={id} />}
                          {canSearch && path !== "/chats" && (
                            <button
                              className="search-filter-button"
                              style={{ top: path === "/chats/all" ? 173 : 163 }}
                              aria-label={t("Search filters")}
                              onClick={() =>
                                path==="/store/product"?navigate("/store",{state:{search:query,openFilters:true}}):setModal(
                                  path.startsWith("/store")
                                    ? "store-filters"
                                    : "chat-filters",
                                )
                              }
                            >
                              <img src="/assets/search-filter.svg" alt="" />
                            </button>
                          )}
                        </div>
                      }
                    />
                  ))}
                  <Route
                    path="/helpers/filters"
                    element={
                      <div className="screen-canvas" style={{ height: 1403 }}>
                        <Helpers />
                      </div>
                    }
                  />
                  <Route path="/booking" element={<FlowPages />} />
                  <Route path="/helpers/compare" element={<FlowPages />} />
                  <Route path={helperHomePath} element={<HelperHome />} />
                  {[earningsPath, '/helper/payments', withdrawalPath, earningsPath + '/receipt/:id'].map(path =>
                    <Route key={path} path={path} element={<HelperEarnings path={location.pathname} />} />)}
                  <Route path="/schedule" element={<FlowPages />} />
                  <Route path="/flow/team-message/:id" element={<Conversation key={location.pathname} channelType="team" />} />
                  {isHelper && <Route path="/flow/message/:id" element={<Conversation key={location.pathname + location.search} channelType="company-booking" />} />}
                  <Route path="/onboarding/*" element={<AuthPages/>}/>{authPaths.filter(path=>!path.startsWith('/onboarding')).map(path=><Route key={path} path={path} element={<AuthPages launching={launching}/>}/>)}
                  {["/complete-profile","/roles","/flow/*","/helper/*","/company/*","/checkout","/orders","/orders/:id"].map(path=><Route key={path} path={path} element={<FlowPages/>}/>)}
                  <Route path="/account" element={<AccountProfile />} />
                  <Route path="/monitoring" element={<Monitoring />} />
                  <Route path="/monitoring/tracking" element={<Tracking />} />
                  <Route path="/monitoring/cameras" element={<Cameras />} />
                  <Route path="/flow/devices" element={<Cameras />} />
                  <Route path="/flow/device/:id" element={<Cameras />} />
                  <Route path="/flow/assistant" element={<AssistantChat />} />
                  <Route
                    path="/chats/conversation"
                    element={<Conversation key={isHelper ? location.search : "conversation"} />}
                  />
                  <Route path="/store/categories" element={<StoreCategories/>}/><Route path="/cart" element={<Cart />} />
                  <Route path="/store/monitoring" element={<Store sectionId="Monitoring" />} />
                  <Route path="/store/mobility" element={<Store sectionId="Mobility" />} />
                  <Route path="/store/nursing" element={<Store sectionId="Nursing" />} />
                  <Route path="/store/cleaning" element={<Store sectionId="Cleaning" />} />
                  <Route
                    path="*"
                    element={
                      <div className="new-content">
                        <h1>{t("Let’s get you home.")}</h1>
                        <Button onClick={() => navigate(roleHome)}>{t("Open MAZBOT")}</Button>
                      </div>
                    }
                  />
                </Routes></div>
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </div>
        {location.pathname === "/chats" && !isHelperInbox && <ChatExpandedSheet app={app} expanded={chatListExpanded} onExpandedChange={setChatListExpanded} />}
        {!cameraPreview && !isFilters && !focusedMessages && !isWithdrawalPath(location.pathname) && !(workflow.role==='company' && isFocusedCompanyPath(location.pathname)) && ![...authPaths,"/complete-profile","/roles"].includes(location.pathname) && <Navigation arabic={arabic} />}
        <FloatingAssistant />
        <AnimatePresence>{isFilters && <FilterSheet key="helper-filters" />}</AnimatePresence>
        <AnimatePresence>
          {toast && (
            <motion.div
              className="toast"
              role="status"
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {t(toast)}
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {modal === "language" && <LanguageSheet language={language} onClose={closeModal} />}
          {modal && !["notifications", "cart-sheet", "language"].includes(modal) && (
            <Dialog
              title={t(modalTitles[modal] || "MAZBOT")}
              onClose={closeModal}
              wide={modal === "camera"}
            >
              <ModalContent modal={modal} app={app} close={closeModal} />
            </Dialog>
          )}
        </AnimatePresence>
        {!handset && <PhoneStatusBar helperHome={workflow.role === "helper" && location.pathname === helperHomePath} />}
        <Experience />
        {launching && <LaunchScreen variant={launchVariant} onComplete={finishLaunch} />}
      </div>
      {!handset && <svg className="phone-hardware" viewBox="0 0 435 872" aria-hidden="true">
        <path fill="black" fillRule="evenodd" d="M70 10H365A60 60 0 0 1 425 70V802A60 60 0 0 1 365 862H70A60 60 0 0 1 10 802V70A60 60 0 0 1 70 10ZM70 30A40 40 0 0 0 30 70V802A40 40 0 0 0 70 842H365A40 40 0 0 0 405 802V70A40 40 0 0 0 365 30Z"/>
        <path fill="black" d="M151 30H284Q276 30 276 38V47Q276 56 267 56H168Q159 56 159 47V38Q159 30 151 30Z"/>
        <rect x="2" y="205" width="10" height="27" rx="5"/>
        <rect x="2" y="241" width="10" height="64" rx="5"/>
        <rect x="2" y="316" width="10" height="64" rx="5"/>
        <rect x="423" y="203" width="10" height="112" rx="5"/>
        <rect x="159" y="831" width="117" height="5" rx="2.5"/>
      </svg>}
      </div>
    </ScreenContext.Provider>
  );
}
const modalTitles = {
  "product-preview":"Explore product",
  reviews: "Customer reviews",
  checks: "Background Checks",
  camera: "Living Room preview",
  settings: "Camera settings",
  alerts: "Recent Alerts",
  call: "Call helper",
  issue: "Report issue",
  notifications: "Notifications",
  favorites: "Saved items",
  "store-filters": "Filter products",
  "chat-filters": "Filter chats",
};
function ModalContent({ modal, app, close }) {
  const navigate=useNavigate();
  const [submitted, setSubmitted] = useState(false);
  const [issue, setIssue] = useState("");
  const [sound, setSound] = useState(app.workflow.cameraAlerts);
  const [zoom, setZoom] = useState(1);
  const [reset, setReset] = useState(0);
  if(modal === "alerts") return <>{app.workflow.devices.filter(d=>!d.online).map(d=><Button secondary key={d.id} onClick={()=>{close();navigate('/flow/device/'+d.id)}}>{t(d.name)}: offline</Button>)}{app.workflow.devices.every(d=>d.online)&&<p>{t("No offline devices.")}</p>}<Button onClick={close}>{t("Done")}</Button></>;
  if (modal === "product-preview") return <ImageExplorer src={app.product.image} alt={t(app.product.name)}/>;
  if (modal === "store-filters" || modal === "chat-filters")
    return (
      <>
        <label className="toggle-row">
          {t(modal === "store-filters"
            ? "Saved products only"
            : "Online helpers only")}
          <input
            type="checkbox"
            checked={modal === "store-filters" ? app.savedOnly : app.onlineOnly}
            onChange={(e) =>
              modal === "store-filters"
                ? app.setSavedOnly(e.target.checked)
                : app.setOnlineOnly(e.target.checked)
            }
          />
        </label>
        <Button onClick={close}>{t("Apply filters")}</Button>
        <Button
          secondary
          onClick={() => {
            app.setSavedOnly(false);
            app.setOnlineOnly(false);
            close();
          }}
        >{t("Reset")}</Button>
      </>
    );
  if (modal === "camera")
    return (
      <>
        <div className="room-viewer">
          <motion.img
            key={reset}
            drag
            dragConstraints={{ left: -50, right: 50, top: -20, bottom: 20 }}
            dragElastic={0.08}
            animate={{ scale: zoom }}
            src="/assets/living-room.png"
            alt={t("Living room")}
          />
        </div>
        <div className="viewer-controls">
          <Button
            secondary
            aria-label={t("Zoom out")}
            onClick={() => setZoom((v) => Math.max(1, v - 0.2))}
          >
            −
          </Button>
          <Button
            secondary
            onClick={() => {
              setZoom(1);
              setReset((v) => v + 1);
            }}
          >{t("Reset view")}</Button>
          <Button
            secondary
            aria-label={t("Zoom in")}
            onClick={() => setZoom((v) => Math.min(2, v + 0.2))}
          >
            +
          </Button>
        </div>
        <Button onClick={()=>{close();navigate('/monitoring/cameras?room=living');}}>{t("Explore in 360°")}</Button>
      </>
    );
  if (modal === "settings")
    return (
      <>
        <label className="toggle-row">{t("Camera alerts")}<input
            type="checkbox"
            checked={sound}
            onChange={(e) => setSound(e.target.checked)}
          />
        </label>
        <Button
          onClick={() => {
            app.setWorkflow(old=>({...old,cameraAlerts:sound}));
            app.setToast("Camera preferences saved");
            close();
          }}
        >{t("Save settings")}</Button>
      </>
    );
  if (modal === "issue")
    return submitted ? (
      <>
        <h3>{t("Report saved")}</h3>
        <p>{t("Your report details have been saved.")}</p>
        <Button onClick={close}>{t("Done")}</Button>
      </>
    ) : (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (issue.trim() && !submitted) {
            app.setWorkflow(current => ({...current, reports:[...(current.reports || []), {
              id: uid(), text: issue.trim(), status: 'Open',
              bookingId: current.selectedBooking, helper: app.person, createdAt: new Date().toISOString(),
            }]}));
            setSubmitted(true);
          }
        }}
      >
        <label className="field">
          <span>{t("What happened?")}</span>
          <textarea
            required
            value={issue}
            onChange={(e) => setIssue(e.target.value)}
            placeholder={t("Describe the issue")}
          />
        </label>
        <Button type="submit" disabled={!issue.trim()}>{t("Save report")}</Button>
      </form>
    );
  if (modal === "reviews")
    return (
      <>
        <p>★ 4.7 · 18 ratings</p>
        <p className="empty">{t("No written reviews yet.")}</p>
      </>
    );
  if (modal === "checks")
    return (
      <>
        <p>{t("Verified documents and profile")}</p>
      </>
    );
  if (modal === "call")
    return (
      <>
        <p>{t("Call ")}{t(app.person)}</p>
        <p>{t("Phone number unavailable. You can send a message instead.")}</p>
        <Button onClick={()=>{close();navigate('/chats/conversation');}}>{t("Open chat")}</Button>
      </>
    );
  if (modal === "favorites")
    return app.saved.length ? (
      <ul className="favorite-list">
        {app.saved.map((key) => (
          <li key={key}>
            {t(storeProductsById.get(key)?.name ||
              catalog.helpers[key]?.name ||
              helperDirectory.find(h=>h.id===key)?.name ||
              app.workflow.team.find(h=>h.id===key)?.name ||
              (key.startsWith('helper:') ? key.slice(7) : null) ||
              "Saved helper")}
            <button
              onClick={() => app.setSaved(app.saved.filter((k) => k !== key))}
            >{t("Remove")}</button>
          </li>
        ))}
      </ul>
    ) : (
      <p className="empty">{t("Tap a heart on a helper or product to save it here.")}</p>
    );
  return (
    <>
      <p>
        {t(modal === "alerts"
          ? "All cameras are working properly."
          : "Your home is up to date.")}
      </p>
      <Button onClick={close}>{t("Done")}</Button>
    </>
  );
}
import { useApp } from "./context/ScreenContext.jsx";
function Enhancements({ screen }) {
  const app = useApp(),
    navigate = useNavigate();
  const benefits=app.product.name==='Monitoring Camera'?['Easy monitoring','Home security','Remote viewing','Simple setup']:app.product.name==='Ramp'?['Easy access','Portable support','Home mobility','Simple setup']:app.product.name==='Cleaning spray bottle'?['Refillable','Easy handling','Reusable bottle','Home cleaning']:['Home readings','Easy operation','Compact size','Everyday care'];
  const addonLabels=app.product.name==='Monitoring Camera'?['Installation support','Setup assistance']:['Product guidance','Care instructions'];
  if (screen === "2051:3241")
    return (
      <>
        <div className="benefit-grid">
          {benefits.map(text=><span key={text}>{t(text)}</span>)}
        </div>
        <div className="addon-options">
          <label>
            <input
              type="checkbox"
              checked={app.addons.includes(addonLabels[0])}
              onChange={(e) =>
                app.setAddons(
                  e.target.checked
                    ? [...app.addons, addonLabels[0]]
                    : app.addons.filter((x) => x !== addonLabels[0]),
                )
              }
            />{" "}
            {t(addonLabels[0])}
          </label>
          <label>
            <input
              type="checkbox"
              checked={app.addons.includes(addonLabels[1])}
              onChange={(e) =>
                app.setAddons(
                  e.target.checked
                    ? [...app.addons, addonLabels[1]]
                    : app.addons.filter((x) => x !== addonLabels[1]),
                )
              }
            />{" "}
            {t(addonLabels[1])}
          </label>
        </div>
        <span className="quantity-live" aria-live="polite">
          <AnimatedNumber value={app.quantity}/>
        </span>
        <button
          className="cart-hotspot"
          aria-label={
            t("Shopping cart, " +
            app.cart.reduce((s, p) => s + p.quantity, 0) +
            " items")
          }
          onClick={() => navigate("/cart")}
        />
      </>
    );
  if (["2051:2752", "2051:2892", "2051:3069"].includes(screen))
    return (
      <>
        <button
          className="cart-hotspot"
          aria-label={
            t("Shopping cart, " +
            app.cart.reduce((s, p) => s + p.quantity, 0) +
            " items")
          }
          onClick={() => navigate("/cart")}
        />
        {app.cart.length > 0 && (
          <span className="cart-count">
            {t(app.cart.reduce((s, p) => s + p.quantity, 0))}
          </span>
        )}
      </>
    );
  if (screen === "2051:2475") return null;
  if (screen === "2051:2607")
    return (
      <motion.button
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        onDragEnd={(_, info) => {
          if (Math.abs(info.offset.y) > 20) navigate("/chats");
        }}
        className="chat-list-handle all"
        aria-label={t("Show favorite chats")}
        onClick={() => navigate("/chats")}
      />
    );
  if (screen === "2051:1435") return null;
  if (screen === "2051:2106") return null;
  if (screen === "2051:2015") return <div style={{position:'absolute',top:845,left:16,right:16}}><Button onClick={()=>navigate('/monitoring/tracking')}>{t("Track your booking")}</Button><Button secondary onClick={()=>navigate('/flow/devices')}>{t("Connected devices")}</Button></div>;
  return null;
}
function HelperFilters() {
  const app = useApp();
  const result = Object.values(catalog.helpers).filter(
    (h) => h.price <= app.filters.budget && h.rating >= app.filters.rating,
  );
  return result.length === 0 ? (
    <div className="helper-empty">
      <h3>{t("No helpers match these filters")}</h3>
      <Button
        onClick={() =>
          app.setFilters({
            service: "Cleaning",
            budget: 600,
            rating: 0,
            date: "",
          })
        }
      >{t("Reset filters")}</Button>
    </div>
  ) : null;
}

function ResultsState({ screen }) {
  const app = useApp();
  const navigate = useNavigate();
  if (screen === "2051:1435") return null;
  const products = Object.entries(catalog.products).filter(
    ([, p]) => p.screen === screen,
  );
  const chats = Object.entries(config.rows).filter(
    ([, r]) => r.screen === screen,
  );
  let empty = false,
    top = 0;
  if (products.length && (app.query || app.savedOnly)) {
    empty = !products.some(
      ([key, p]) =>
        (!app.savedOnly || app.saved.includes(key)) &&
        matchesLocalized(app.query, p.name),
    );
    top = screen === "2051:2752" ? 604 : 333;
  } else if (chats.length && (app.query || app.onlineOnly)) {
    empty = !chats.some(
      ([, r]) =>
        (!app.onlineOnly || !r.text.includes("Offline")) &&
        matchesLocalized(app.query, r.text),
    );
    top = screen === "2051:2475" ? 413 : 224;
  }
  return empty ? (
    <div className="product-empty" style={{ top }} role="status">
      <h3>{t("No matches found")}</h3>
      <p>{t("Try another search or reset your filters.")}</p>
      <Button
        secondary
        onClick={() => {
          app.setQuery("");
          app.setSavedOnly(false);
          app.setOnlineOnly(false);
        }}
      >{t("Reset search")}</Button>
    </div>
  ) : null;
}
