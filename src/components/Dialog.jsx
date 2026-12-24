import React from "react";
import { useEffect, useRef } from "react";
import { motion, useDragControls, useIsPresent, useReducedMotion } from "motion/react";
import { t } from "../data/messages.js";
export default function Dialog({ title, onClose, children, wide = false, sheet = false, closing = false, onExited, active = true, className = '', lang, dir, closeLabel = t('Close dialog'), titleIcon }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const reduced = useReducedMotion();
  const drag = useDragControls();
  const leaving = !useIsPresent() || closing;
  const offstage = reduced ? { opacity: 0 } : sheet ? { y: "105%" } : { y: 40, opacity: 0, scale: .97 };
  const onstage = reduced ? { opacity: 1 } : sheet ? { y: 0 } : { y: 0, opacity: 1, scale: 1 };
  useEffect(() => {
    if (!active) return;
    const prior = document.activeElement;
    const dialog = ref.current;
    dialog.focus({preventScroll:true});
    const key = (e) => {
      if (e.key === "Escape") { e.preventDefault(); closeRef.current(); }
      if (e.key === "Tab") {
        const els = [
          ...dialog.querySelectorAll("button,input,select,textarea,a[href]"),
        ].filter((e) => !e.disabled && !e.closest('[inert]') && !e.hidden);
        if (!els.length) {
          e.preventDefault();
          return;
        }
        if (
          e.shiftKey &&
          (document.activeElement === els[0] ||
            document.activeElement === dialog)
        ) {
          e.preventDefault();
          els.at(-1).focus({preventScroll:true});
        } else if (!e.shiftKey && document.activeElement === els.at(-1)) {
          e.preventDefault();
          els[0].focus({preventScroll:true});
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      prior?.focus({preventScroll:true});
    };
  }, [active]);
  return (
    <div
      className={"dialog-backdrop" + (sheet ? " store-sheet-backdrop" + (closing ? " is-closing" : "") : "")}
      style={leaving ? { pointerEvents: "none" } : undefined}
      onClick={onClose}
    >
      <motion.i className="dialog-scrim" aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: closing ? 0 : 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .24 }} />
      <motion.section
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={["dialog", wide && "viewer-dialog", sheet && "store-filter-sheet", className].filter(Boolean).join(" ")}
        lang={lang}
        dir={dir}
        variants={{
          offstage, onstage: { ...onstage, transition: reduced ? { duration: 0 } : { type: "spring", visualDuration: .38, bounce: .1 } },
          leaving: { ...offstage, transition: { duration: reduced ? 0 : .26, ease: [.4, 0, .8, .4] } },
        }}
        initial="offstage"
        animate={closing ? "leaving" : "onstage"}
        exit="leaving"
        onAnimationComplete={name => { if (name === "leaving" && closing) onExited?.(); }}
        drag="y"
        dragControls={drag}
        dragListener={false}
        dragSnapToOrigin
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: .04, bottom: .9 }}
        onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 650) closeRef.current(); }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dialog-title" onPointerDown={event => { if (!reduced && !event.target.closest("button")) drag.start(event); }}>
          {titleIcon}
          <h2>{title}</h2>
          <button type="button" className="dialog-close" aria-label={closeLabel} onClick={onClose}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
        </div>
        {children}
      </motion.section>
    </div>
  );
}
