import { t } from "../data/messages.js";
import React from "react";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useDragControls, useReducedMotion } from "motion/react";
import { useApp } from "../context/ScreenContext.jsx";
import { Button, Field } from "./Primitives.jsx";
import { services, localDate, discoveryHelpers, matchesHelper, normalizeService } from "../data/workflow.js";
import { canDiscoverHelper, nationalityKey } from "../data/helperDashboard.js";
export default function FilterSheet() {
  const ref = useRef(null),dragControls=useDragControls(),reduced=useReducedMotion();
  const app = useApp();
  const navigate = useNavigate();
  const [draft, setDraft] = useState(app.filters);
  const directory = discoveryHelpers(app.workflow);
  const nationalities = new Map();
  for (const helper of directory) {
    const key = nationalityKey(helper.nationality);
    if (key && canDiscoverHelper(helper) && helper.active !== false && !nationalities.has(key)) {
      nationalities.set(key, helper.nationality.trim());
    }
  }
  const nationality = nationalityKey(draft.nationality);
  if (nationality && !nationalities.has(nationality)) nationalities.set(nationality, draft.nationality);
  const matches=directory.filter(h=>matchesHelper(h,draft) &&
    (!draft.date || !draft.time || app.checkAppointment({helper:h.name,helperId:h.id},draft,h))).length;
  const set = (key, value) => setDraft((v) => ({ ...v, [key]: value }));
  useEffect(() => {
    const el = ref.current;
    el.focus();
    const handler = (e) => {
      if (e.key === "Escape") navigate("/helpers");
      if (e.key === "Tab") {
        const list = [...el.querySelectorAll("button,input,select")];
        if (
          e.shiftKey &&
          (document.activeElement === list[0] || document.activeElement === el)
        ) {
          e.preventDefault();
          list.at(-1).focus();
        } else if (!e.shiftKey && document.activeElement === list.at(-1)) {
          e.preventDefault();
          list[0].focus();
        }
      }
    };
    el.addEventListener("keydown", handler);
    return () => el.removeEventListener("keydown", handler);
  }, [navigate]);
  return (
    <motion.div
      className="filter-backdrop"
      initial={reduced ? false : "hidden"}
      animate="visible"
      exit="exit"
      variants={{
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { duration: reduced ? 0 : 0.18 } },
        exit: { opacity: 0, transition: { duration: reduced ? 0 : 0.16 } },
      }}
      onClick={e=>{if(e.target===e.currentTarget)navigate("/helpers")}}
    >
      <motion.section
        ref={ref}
        tabIndex={-1}
        className="filter-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={t("Filter Helpers")}
        drag="y"
        dragListener={false}
        dragControls={dragControls}
        dragConstraints={{top:0,bottom:0}}
        dragElastic={{top:0,bottom:.25}}
        onDragEnd={(_,info)=>{if(info.offset.y>85||info.velocity.y>600)navigate("/helpers")}}
        variants={{
          hidden: { y: reduced ? 0 : 92 },
          visible: {
            y: 0,
            transition: reduced
              ? { duration: 0 }
              : { type: "spring", damping: 34, stiffness: 390, mass: 0.8 },
          },
          exit: {
            y: reduced ? 0 : 72,
            transition: reduced
              ? { duration: 0 }
              : { duration: 0.17, ease: [0.4, 0, 1, 1] },
          },
        }}
      >
        <div className="filter-title" style={{touchAction:"none"}} onPointerDown={e=>{if(!e.target.closest("button"))dragControls.start(e)}}>
          <button
            aria-label={t("Close filters")}
            onClick={() => navigate("/helpers")}
          >
            ×
          </button>
          <h2>{t("Filter Helpers")}</h2>
          <button
            onClick={() =>
              setDraft({
                service: "Cleaning",
                budget: 600,
                rating: 0,
                date: "",
              })
            }
          >{t("Reset")}</button>
        </div>
        <div className="filter-banner">
          <h3>{t("Find the")}<br />{t("Right Helper")}<br />{t("for you")}</h3>
          <img src="/assets/b713a.png" alt="" />
        </div>
        <div className="filter-body">
          <h3>{t("Service")}</h3>
          <p>{t("Choose the service you need")}</p>
          <div className="chips">
            {services.map((s) => {
              const label = ({ Gardening: "Gardener", Driving: "Driver", Cooking: "Chef", Nursing: "Nurse", Nanny: "BabySitter" })[s] || s;
              return <button
                key={s}
                aria-pressed={normalizeService(draft.service) === normalizeService(label)}
                onClick={() => set("service", label)}
              >
                {t(label)}
              </button>;
            })}
          </div>
          <h3>{t("Availability")}</h3>
          <p>{t("Sun-Thu, 9:00 AM - 5:00 PM")}</p>
          <Field
            label={t("Preferred date")}
            type="date"
            min={localDate()}
            value={draft.date}
            onChange={(e) => set("date", e.target.value)}
          />
          <label className="field">
            <span>{t("Daily budget · EGP ")}{t(draft.budget)}</span>
            <input
              aria-label={t("Maximum daily budget")}
              type="range"
              min="300"
              max="10000"
              step="25"
              value={draft.budget}
              onChange={(e) => set("budget", +e.target.value)}
            />
          </label>
          <label className="field">
            <span>{t('Nationality')}</span>
            <select value={nationality} onChange={event => set('nationality', event.target.value)}>
              <option value="">{t('Any nationality')}</option>
              {[...nationalities].sort((a, b) => t(a[1]).localeCompare(t(b[1]))).map(([key, label]) =>
                <option key={key} value={key}>{t(label)}</option>
              )}
            </select>
          </label>
          <label className="field">
            <span>{t("Minimum rating")}</span>
            <select
              value={draft.rating}
              onChange={(e) => set("rating", +e.target.value)}
            >
              <option value="0">{t("All helpers")}</option>
              <option value="4.5">4.5 and above</option>
              <option value="4.8">4.8 and above</option>
            </select>
          </label>
          <div className="filter-results" aria-live="polite"><p>{matches}{t(" matching ")}{t(matches===1?"helper":"helpers")}{t(" within your budget")}</p><Button
            onClick={() => {
              app.setFilters(draft);
              app.setService(draft.service);
              navigate("/helpers");
            }}
          >{t("Show ")}{matches} {t(matches === 1 ? "helper" : "helpers")}
          </Button></div>
        </div>
      </motion.section>
    </motion.div>
  );
}
