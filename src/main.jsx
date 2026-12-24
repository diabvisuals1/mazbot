import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { MotionConfig } from "motion/react";
import App from "./App.jsx";
import { toFramePoint } from "./motion/frame.js";
import { claimLaunchVariant } from "./components/LaunchScreen.jsx";
import catalog from "./data/catalog.json";
import { initializePrototypeData } from "./data/prototypeData.js";
import { initialWorkflow } from "./data/workflow.js";
import { initializeLanguage } from "./data/language.js";
import "./styles/fonts.css";
import "./styles/design.css";
import "./styles/app.css";
import "./styles/flow.css";
import "./styles/experience.css";
import "./styles/brand-pages.css";
import "./styles/phone-frame.css";
import "./styles/chat-motion.css";
import "./styles/helper-home.css";
import "./styles/handset.css";
import "./styles/locale.css";
import "./styles/motion.css";
initializePrototypeData(window.localStorage, { initialWorkflow, products: Object.values(catalog.products) });
initializeLanguage();
const launchVariant = claimLaunchVariant();

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <MotionConfig reducedMotion="user" transformPagePoint={toFramePoint}>
        <App launchVariant={launchVariant} />
      </MotionConfig>
    </BrowserRouter>
  </React.StrictMode>,
);
