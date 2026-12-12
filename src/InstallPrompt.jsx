import { useEffect, useState, useSyncExternalStore } from "react";
import { canInstall, subscribe, promptInstall } from "./install.js";

const KEY = "lodgelink-install-snooze";
const WEEK = 7 * 864e5;

const standalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const snoozed = () => {
  try { return Date.now() - Number(localStorage.getItem(KEY) || 0) < WEEK; } catch { return false; }
};
const snooze = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch {} };

export function InstallButton() {
  const can = useSyncExternalStore(subscribe, canInstall);
  if (!can || standalone()) return null;
  return <button className="ghost" onClick={promptInstall}>Install app</button>;
}

export default function InstallPrompt() {
  const can = useSyncExternalStore(subscribe, canInstall);
  const ios = isIOS();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (standalone() || snoozed() || (!can && !ios)) return;
    const t = setTimeout(() => setOpen(true), 2500);
    return () => clearTimeout(t);
  }, [can, ios]);

  if (!open || standalone() || (!can && !ios)) return null;

  const install = async () => {
    const outcome = await promptInstall();
    setOpen(false);
    if (outcome === "dismissed") snooze();
  };
  const later = () => { snooze(); setOpen(false); };

  return (
    <div className="install" role="dialog" aria-label="Install the LodgeLink app">
      <img src="/icons/icon-192.png" width="48" height="48" alt="" />
      <div className="install-text">
        <strong>Install LodgeLink</strong>
        <p>{can ? "Add the dashboard to your home screen. It opens like an app." : "Tap Share, then Add to Home Screen."}</p>
      </div>
      <div className="install-actions">
        {can && <button className="solid" onClick={install}>Install</button>}
        <button className="ghost" onClick={later}>Not now</button>
      </div>
    </div>
  );
}
