import { t } from "../../data/messages.js";
import React from 'react';
import {enhance} from './controls.jsx';
const assetPathPrefix = "/assets/auth";
const imgEllipse12 = `${assetPathPrefix}/f787b.svg`;
const imgEllipse13 = `${assetPathPrefix}/65e74.svg`;
const imgBody = `${assetPathPrefix}/e66ad.svg`;
const imgTime = `${assetPathPrefix}/ea77a.svg`;
const imgReception = `${assetPathPrefix}/50e69.svg`;
const imgWiFi = `${assetPathPrefix}/0be8d.svg`;
const imgBattery = `${assetPathPrefix}/55081.svg`;
const imgVector = `${assetPathPrefix}/5165b.svg`;
const imgVector1 = `${assetPathPrefix}/45125.svg`;
const imgVector2 = `${assetPathPrefix}/4eb9c.svg`;
const imgIsolationMode = `${assetPathPrefix}/99631.svg`;
const imgLayer1 = `${assetPathPrefix}/28ec0.svg`;
const imgVector3 = `${assetPathPrefix}/c2256.svg`;
const imgVector4 = `${assetPathPrefix}/3ae46.svg`;
const imgVector5 = `${assetPathPrefix}/845c6.svg`;

export default function LoginScreen({ui}) {
  return enhance((
    <div className="auth-design-0" data-node-id="2140:2704" data-name="Login Screen">
      <div className="auth-design-160" data-node-id="2140:2705">
        <div className="auth-design-161">
          <img alt="" className="auth-design-30" src={imgEllipse12} />
        </div>
      </div>
      <div className="auth-design-162" data-node-id="2140:2706">
        <div className="auth-design-163">
          <img alt="" className="auth-design-30" src={imgEllipse13} />
        </div>
      </div>
      <div className="auth-design-164" data-node-id="2140:2707" data-name="body">
        <img alt="" className="auth-design-8" src={imgBody} />
      </div>
      <div className="auth-design-25" data-node-id="2140:2708" data-name="Home Bar">
        <div className="auth-design-26" data-node-id="2140:2709" data-name="Rectangle" />
      </div>
      <div className="auth-design-35" data-node-id="2140:2710" data-name="Status Bar">
        <div className="auth-design-36" data-node-id="2140:2711" data-name="Time">
          <div className="auth-design-37" data-node-id="2140:2712" data-name="Time">
            <img alt="" className="auth-design-8" src={imgTime} />
          </div>
        </div>
        <div className="auth-design-38" data-node-id="2140:2714" data-name="Notch Frame">
          <div className="auth-design-39" data-node-id="2140:2715" data-name="Notch" />
        </div>
        <div className="auth-design-40" data-node-id="2140:2716" data-name="Icons">
          <div className="auth-design-41" data-node-id="2140:2717" data-name="Reception">
            <img alt="" className="auth-design-8" src={imgReception} />
          </div>
          <div className="auth-design-41" data-node-id="2140:2722" data-name="Wi-fi">
            <img alt="" className="auth-design-8" src={imgWiFi} />
          </div>
          <div className="auth-design-42" data-node-id="2140:2724" data-name="Battery">
            <img alt="" className="auth-design-8" src={imgBattery} />
          </div>
        </div>
      </div>
      <p className="auth-design-165" data-node-id="2140:2728">{t("Welcome back!")}</p>
      <div className="auth-design-166" data-node-id="2140:2729">
        <p className="auth-design-47">{t("Log in continue with trusted")}</p>
        <p className="auth-design-10">{t("help and home services")}</p>
      </div>
      <div className="auth-design-167" data-node-id="2140:2730">
        <div className="auth-design-133" data-node-id="2140:2731" data-name="Vector">
          <div className="auth-design-134">
            <img alt="" className="auth-design-30" src={imgVector} />
          </div>
        </div>
        <p className="auth-design-135" dir="auto" data-node-id="2140:2732">{t("Password")}</p>
        <div className="auth-design-136" data-node-id="2140:2733" data-name="Vector">
          <div className="auth-design-137">
            <img alt="" className="auth-design-30" src={imgVector1} />
          </div>
        </div>
      </div>
      <div className="auth-design-168" data-node-id="2140:2734">
        <div className="auth-design-139" data-node-id="2140:2735" data-name="Vector">
          <div className="auth-design-140">
            <img alt="" className="auth-design-30" src={imgVector2} />
          </div>
        </div>
        <p className="auth-design-131" dir="auto" data-node-id="2140:2736">{t("Phone number")}</p>
      </div>
      <a className="auth-design-169" data-node-id="2140:2737">
        <p className="auth-design-124">{t("Forgot Password?")}</p>
      </a>
      <div className="auth-design-170" data-node-id="2140:2738" data-name="Isolation_Mode">
        <img alt="" className="auth-design-8" src={imgIsolationMode} />
        <p className="auth-design-116" data-node-id="2140:2740">{t("Log in")}</p>
      </div>
      <p className="auth-design-171" data-node-id="2140:2741">{t("Dont have an account?")}</p>
      <a className="auth-design-172" data-node-id="2140:2742">
        <p className="auth-design-124">{t("Sign up")}</p>
      </a>
      <div className="auth-design-173" data-node-id="2140:2744">
        <div className="auth-design-173" data-node-id="2140:2745">
          <div className="auth-design-174" data-node-id="2140:2746" data-name="Layer_1">
            <img alt="" className="auth-design-8" src={imgLayer1} />
          </div>
        </div>
      </div>
      <div className="auth-design-175" data-node-id="2140:2753" style={{ containerType: "size" }}>
        <div className="auth-design-106">
          <div className="auth-design-23" data-name="Vector">
            <img alt="" className="auth-design-8" src={imgVector3} />
          </div>
        </div>
      </div>
      <div className="auth-design-176" data-node-id="2140:2754" style={{ containerType: "size" }}>
        <div className="auth-design-108">
          <div className="auth-design-23">
            <div className="auth-design-109">
              <img alt="" className="auth-design-30" src={imgVector4} />
            </div>
          </div>
        </div>
      </div>
      <div className="auth-design-177" data-node-id="2140:2755" style={{ containerType: "size" }}>
        <div className="auth-design-178">
          <div className="auth-design-23" data-name="Vector">
            <img alt="" className="auth-design-8" src={imgVector5} />
          </div>
        </div>
      </div>
    </div>
  ), ui);
}
