import { inlineDirection, t } from "../data/messages.js";
import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams, useNavigate, useParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '../context/ScreenContext.jsx';
import '../styles/cameras.css';

const Room360 = lazy(() => import('../components/Room360.jsx'));
const photos = { living: '/assets/living-room.png', entrance: '/assets/42188.png', kitchen: '/assets/0a6af.png', bedroom: '/assets/8ed18.png' };
function CameraIcon({ offline = false }) { return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="6" width="13" height="12" rx="4"/><path d="m16 10 5-3v10l-5-3"/>{offline && <path d="m3 3 18 18"/>}</svg>; }
function PlayIcon() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.6c0-1 1.1-1.6 1.9-1.1l10 6.4c.8.5.8 1.7 0 2.2l-10 6.4A1.3 1.3 0 0 1 8 18.4Z"/></svg>; }

export default function CamerasPage() {
  const app = useApp(), { workflow } = app, navigate = useNavigate(), reduced = useReducedMotion();
  const devices = workflow.devices || [], [params, setParams] = useSearchParams(), route = useParams();
  const [recheck, setRecheck] = useState(false), [checked, setChecked] = useState(false);
  const timer = useRef(null), mainRef = useRef(null);
  const selectedId = params.get('room') || route.id;
  const selected = devices.find(device => device.id === selectedId);
  const online = devices.filter(device => device.online).length, offline = devices.length - online;
  const living = devices.find(device => device.id === 'living') || devices[0];
  const otherRooms = devices.filter(device => device.id !== living?.id);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    setChecked(false); setRecheck(false); clearTimeout(timer.current);
    const frame = requestAnimationFrame(() => mainRef.current?.closest('.app-scroll')?.scrollTo({ top: 0, behavior: 'instant' }));
    return () => cancelAnimationFrame(frame);
  }, [selectedId]);
  const choose = id => setParams({ room: id });
  const close = () => route.id ? navigate('/monitoring/cameras') : setParams({});
  const press = reduced ? undefined : { scale: .98 };
  if (app.cameraPreview) return <main ref={mainRef} className="cameras-page cameras-page-immersive" aria-label={t(`${app.cameraPreview.name} 360 preview`)}>
    <Suspense fallback={<div className="camera-view-loading" role="status" aria-label={t("Loading room preview")}/>}>
      <Room360 key={app.cameraPreview.id} room={app.cameraPreview.id} roomName={app.cameraPreview.name}/>
    </Suspense>
  </main>;
  return <main ref={mainRef} className="cameras-page">
    {selectedId ? <section className="camera-details" aria-label={t("Camera details")}>
      <button className="camera-return" onClick={close}><span dir="ltr" aria-hidden="true" data-directional-icon>‹</span>{t("All cameras")}</button>
      {selected ? <motion.div key={selected.id} initial={{ opacity: 0, y: reduced ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .22 }}>
        <div className="camera-detail-title"><div><span className="cameras-eyebrow">{t(selected.online ? 'LOOK AROUND' : 'CONNECTION HELP')}</span><h2>{t(selected.name)}</h2></div><span className={'camera-status-pill' + (!selected.online ? ' is-offline' : '')}>{t(selected.online ? 'Online' : 'Offline')}</span></div>
        <div className="camera-offline"><span className="camera-offline-icon"><CameraIcon offline/></span><h3>{t("Let’s get this camera back.")}</h3><p>{t(selected.name)}{t(" is offline. There is no room preview available.")}</p><ol><li><span>1</span>{t("Check that the camera has power.")}</li><li><span>2</span>{t("Make sure it’s on your home Wi-Fi.")}</li><li><span>3</span>{t("Restart the camera, then check again.")}</li></ol><button disabled={recheck} onClick={() => { setRecheck(true); setChecked(false); timer.current = setTimeout(() => { setRecheck(false); setChecked(true); }, 650); }}>{t(recheck ? 'Checking status…' : 'Check status again')}<span aria-hidden="true">↻</span></button>{checked && <p className="camera-recheck" role="status">{t("This camera is still offline. Check its power and Wi-Fi, then try again.")}</p>}</div>
        <button className="camera-detail-assistant" onClick={() => navigate('/flow/assistant')}>{t("Ask your home assistant ")}<span aria-hidden="true" data-directional-icon>↗</span></button>
      </motion.div> : <div className="cameras-empty"><CameraIcon/><h2>{t("Room not found")}</h2><p>{t("Choose one of your cameras to continue.")}</p></div>}
    </section> : <>
      <div className="camera-status-bar"><img src="/assets/9d2af.png" alt=""/><strong>{t(online)}{t(" Cameras Online")}</strong><span className="camera-status-divider"/><button onClick={() => app.setModal('alerts')} aria-label={t(offline ? offline + ' offline cameras, view alerts' : 'View camera connection status')}><i className={offline ? 'offline' : ''}/>{t(offline ? offline + ' offline' : 'Connected')}</button></div>
      {living ? <motion.button className="camera-main-preview" whileTap={press} onClick={() => choose(living.id)} aria-label={t(living.name + (living.online ? ', open 360 room preview' : ', offline, view connection help'))}><img src={photos[living.id] || photos.living} alt={t(living.name + ' room preview')}/><span className="camera-room-chip"><i className={!living.online ? 'offline' : ''}/>{t(living.name)}</span><span className="camera-play">{living.online ? <PlayIcon/> : <CameraIcon offline/>}</span></motion.button> : <div className="cameras-empty"><CameraIcon/><h2>{t("No cameras yet")}</h2><p>{t("Your connected rooms will appear here.")}</p></div>}
      <div className="camera-room-row">{otherRooms.map(device => <motion.button key={device.id} whileTap={press} className="camera-room-card" onClick={() => choose(device.id)} aria-label={t(device.name + (device.online ? ', online, open 360 room preview' : ', offline, view connection help'))}><span className="camera-room-photo"><img src={photos[device.id] || photos.living} alt=""/><span className="camera-small-play">{device.online ? <PlayIcon/> : <CameraIcon offline/>}</span></span><strong><i className={!device.online ? 'offline' : ''}/>{t(device.name)}</strong><span className={'camera-status-pill' + (!device.online ? ' is-offline' : '')}>{t(device.online ? 'Online' : 'Offline')}</span></motion.button>)}</div>
      <motion.button whileTap={press} className="camera-ai-insight" onClick={() => navigate('/flow/assistant')}><img src="/assets/05d09.png" alt=""/><span><strong>{t("Your home, at a glance.")}</strong><small>{offline ? inlineDirection() === -1 ? `الكاميرات المتصلة: ${t(online)}. راجع الكاميرات غير المتصلة: ${t(offline)}.` : online + ' cameras online. Let’s check the other ' + offline + '.' : t('All your cameras are online.')}</small><b>{t("Ask AI ")}<span aria-hidden="true" data-directional-icon>↗</span></b></span></motion.button>
      <div className="camera-quick-actions"><motion.button whileTap={press} onClick={() => app.setModal('alerts')}><img src="/assets/265f7.png" alt=""/><span>{t("Recent Alerts")}</span>{offline > 0 && <i className="camera-alert-count">{offline}</i>}</motion.button><motion.button whileTap={press} onClick={() => app.setModal('settings')}><img src="/assets/c7808.png" alt=""/><span>{t("Camera settings")}</span></motion.button></div>
    </>}
  </main>;
}
